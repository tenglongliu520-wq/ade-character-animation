// Conservative local cues from the user's submitted turn. Distress takes priority.
const CONCERN = /委屈|难受|很难过|好难过|想哭|害怕|崩溃|好焦虑|好尴尬|被.{0,8}(当众批评|羞辱|骂)|压力很大/;
const POSITIVE = /终于(说|搞定|完成)|对方同意了|客户同意了|成功了|解决了|有进展了|顺利通过|好消息|说开了|我做到了/;
const SURPRISE = /居然|竟然|没想到|出乎意料|怎么会这样|临时叫我.{0,4}上台/;
const AMBIGUOUS = /^(如果|假如|比如|假设)|不一定|还没|差点/;

function classifyReaction(text) {
  const value = typeof text === 'string' ? text.trim() : '';
  if (CONCERN.test(value)) return 'concerned';
  if (AMBIGUOUS.test(value)) return 'neutral';
  if (POSITIVE.test(value)) return 'encouraging';
  if (SURPRISE.test(value)) return 'surprised';
  return 'neutral';
}

const frameIntervals = {
  "greeting": 194,
  "idle": 258,
  "blink": 111,
  "idleGlance": 166,
  "idleTilt": 166,
  "idleLift": 166,
  "idleSmile": 166,
  "listening": 175,
  "thinking": 166,
  "speaking": 194,
  "surprised": 120,
  "concerned": 166,
  "encouraging": 157,
  "completed": 175,
  "textReply": 120
};

module.exports = { classifyReaction, frameIntervals };
