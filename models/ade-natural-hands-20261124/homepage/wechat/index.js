const { withGuide } = require('../../onboarding');
const { apiOrigin } = require('../../config');
const catalog = require('../../generated/scene-catalog');
const { openCatalogScene, quickReply } = require('../../script-detail');

const { classifyReaction, frameIntervals } = require('./ade-motion');
const idleMotions = ['idle', 'blink', 'idleGlance', 'idleTilt', 'idleLift', 'idleSmile'];
const idlePortrait = { motion: '', frameLeft: 0, frameTop: 0 };

const starters = [
  '同事临时找我帮忙，我想婉拒。',
  '工作出了差错，怎么跟领导解释？',
  '家人又催婚了，我想把话说清楚。'
];

const sceneKeywords = [
  [/(加班|下班.*留下)/, 'W05'],
  [/(借.*钱|借款)/, 'F11'],
  [/(甩锅|推卸责任)/, 'W03'],
  [/(道歉|对不起).*(领导|上司)|(领导|上司).*(道歉|失误)/, 'W01']
];

function localSuggestion(content) {
  const id = sceneKeywords.find(([pattern]) => pattern.test(content))?.[1];
  const scene = catalog.find(item => item.id === id || (item.short.length >= 4 && content.includes(item.short)));
  if (!scene) return null;
  if (scene.id === 'W05') {
    return { id:scene.id, title:'临时加班，今天已有安排', reply:'我今天已有安排，没法留下加班。离开前我可以先把最紧急的事项交接一下。' };
  }
  return { id:scene.id, title:scene.short, reply:quickReply(scene.a1) || scene.a1 };
}

function readReply(data) {
  const lines = String(data).split('\n');
  let answer = '';
  let complete = false;
  for (const line of lines) {
    if (!line.startsWith('data:')) continue;
    const packet = JSON.parse(line.slice(5));
    if (packet.error) throw new Error(packet.error);
    if (packet.delta) answer += packet.delta;
    if (packet.done) complete = true;
  }
  if (!complete || !answer.trim()) throw new Error('这次没能完成回答，请重试。');
  return answer;
}

Page(withGuide({
  data: { starters, selectedStarter: '', draft: '', canSend: false, busy: false, messages: [], scrollTo: '', notice: '', offlineHelp: false, suggestion: null, ...idlePortrait },

  onShow() {
    const tabBar = this.getTabBar && this.getTabBar();
    if (tabBar) tabBar.select('pages/home/index');
    this.avatarVisible = true;
    if (!this.avatarWelcomed) {
      this.avatarWelcomed = true;
      this.playAvatar('greeting');
    } else if (this.data.busy) {
      this.playAvatar('thinking', true);
    } else {
      this.scheduleAvatarIdle();
    }
  },

  onHide() {
    this.avatarVisible = false;
    this.stopAvatar();
  },

  stopAvatar() {
    if (this.avatarTimer) clearTimeout(this.avatarTimer);
    if (this.avatarIdleTimer) clearTimeout(this.avatarIdleTimer);
  },

  scheduleAvatarIdle() {
    if (this.avatarIdleTimer) clearTimeout(this.avatarIdleTimer);
    if (!this.avatarVisible || this.data.busy || this.data.draft.trim() || this.avatarDraftFocused) return;
    this.avatarIdleTimer = setTimeout(() => {
      const options = idleMotions.filter(motion => motion !== this.lastAvatarIdle);
      this.lastAvatarIdle = options[Math.floor(Math.random() * options.length)];
      this.playAvatar(this.lastAvatarIdle);
    }, 8000 + Math.random() * 7000);
  },

  playAvatar(motion, loop = false, after) {
    this.stopAvatar();
    if (!this.avatarVisible) return;
    const interval = frameIntervals[motion];
    let frame = 0;
    const nextFrame = () => {
      if (frame === 10) {
        if (loop) frame = 0;
        else {
          if (after) after();
          else {
            this.setData(idlePortrait);
            this.scheduleAvatarIdle();
          }
          return;
        }
      }
      this.setData({ motion, frameLeft: -(frame % 5) * 100, frameTop: -Math.floor(frame / 5) * 100 });
      frame++;
      this.avatarTimer = setTimeout(nextFrame, interval);
    };
    nextFrame();
  },

  greetAvatar() {
    if (!this.data.busy) this.playAvatar('greeting');
  },

  focusDraft() {
    this.avatarDraftFocused = true;
    if (this.data.busy) return;
    this.playAvatar('listening');
  },

  blurDraft() {
    this.avatarDraftFocused = false;
    if (!this.data.motion) this.scheduleAvatarIdle();
  },

  editDraft(event) {
    this.updateDraft(event.detail.value);
  },

  selectStarter(event) {
    if (this.data.busy || this.data.messages.length || (this.data.canSend && !this.data.selectedStarter)) return;
    this.updateDraft(event.currentTarget.dataset.starter);
  },

  updateDraft(draft) {
    this.setData({
      draft, canSend: !!draft.trim(), selectedStarter: starters.includes(draft) ? draft : '',
      suggestion: null, offlineHelp: false, notice: ''
    });
    if (this.avatarIdleTimer) clearTimeout(this.avatarIdleTimer);
  },

  send() {
    const content = this.data.draft.trim();
    if (!content || this.data.busy) return;

    const history = this.data.messages.slice(-8);
    const user = { id: 'message-' + this.data.messages.length, role: 'user', content };
    const visible = [...this.data.messages, user];
    this.previousMessages = this.data.messages;
    this.pendingText = content;
    this.setData({ busy: true, draft: '', canSend: false, selectedStarter: '', messages: visible, scrollTo: user.id, notice: '', offlineHelp: false, suggestion: null });
    const reaction = classifyReaction(content);
    const think = () => { if (this.data.busy) this.playAvatar('thinking', true); };
    if (reaction === 'neutral') think();
    else this.playAvatar(reaction, false, think);
    const request = wx.request({
      url: apiOrigin + '/api/ade/chat',
      method: 'POST',
      header: { 'content-type': 'application/json' },
      dataType: 'text',
      timeout: 25000,
      data: { messages: [...history, user].map(({ role, content }) => ({ role, content })) },
      success: ({ data, statusCode }) => {
        if (this.request !== request) return;
        try {
          if (statusCode !== 200) {
            let detail;
            try { detail = JSON.parse(data).detail; } catch {}
            throw new Error(detail || '阿德暂时连不上，请稍后重试。');
          }
          const reply = { id: 'message-' + visible.length, role: 'assistant', content: readReply(data) };
          this.request = null;
          this.setData({ busy: false, messages: [...visible, reply], scrollTo: reply.id });
          this.playAvatar('textReply');
        } catch (error) {
          this.restoreDraft(error.message, true);
        }
      },
      fail: () => {
        if (this.request === request) this.restoreDraft('暂时无法连接阿德，文字已保留。', true);
      }
    });
    this.request = request;
  },

  restoreDraft(notice, offlineHelp = false) {
    this.request = null;
    this.stopAvatar();
    this.setData(idlePortrait);
    const draft = [this.pendingText, this.data.draft].filter(Boolean).join('\n');
    this.setData({
      busy: false, draft, canSend: !!draft.trim(), messages: this.previousMessages, scrollTo: '', notice,
      offlineHelp, suggestion:offlineHelp ? localSuggestion(this.pendingText) : null
    });
  },

  openSuggestion() {
    if (this.data.suggestion) openCatalogScene(this.data.suggestion.id);
  },

  searchScenes() {
    const { globalData } = getApp();
    globalData.openSceneSearch = true;
    wx.switchTab({ url:'/pages/exchange/index', fail: () => { globalData.openSceneSearch = false; } });
  },

  stop() {
    const request = this.request;
    if (!request) return;
    this.restoreDraft('已停止回答，文字已保留。');
    request.abort();
  },

  clear() {
    if (!this.data.busy) this.setData({ messages: [], scrollTo: '', notice: '', offlineHelp: false, suggestion: null });
  },

  onUnload() {
    this.avatarVisible = false;
    this.stopAvatar();
    const request = this.request;
    this.request = null;
    if (request) request.abort();
  }
}));
