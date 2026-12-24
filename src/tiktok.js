const { TikTokLiveConnection, WebcastEvent } = require('tiktok-live-connector');

// Connects only when asked. It never reconnects by itself.
function connect(username, apiKey, send, status) {
  const live = new TikTokLiveConnection(username, apiKey ? { apiKey } : {});
  let stopped = false;
  const say = text => { if (!stopped) { console.log('TikTok:', text); status(text); } };
  const who = d => d.user?.nickname || d.user?.uniqueId || d.user?.displayId || 'viewer';

  live.on(WebcastEvent.CHAT, d => {
    const comment = d.comment || d.content || '';
    console.log('CHAT', who(d), comment);
    send({ type: 'chat', name: who(d), comment });
  });
  live.on(WebcastEvent.GIFT, d => {
    const gift = d.giftDetails || d.gift || d.extendedGiftInfo || {};
    // streak gifts arrive many times; count them once, when the streak ends
    if ((gift.giftType ?? gift.type) === 1 && !d.repeatEnd) return;
    const giftName = gift.giftName || gift.name || '';
    const count = Number(d.repeatCount) || 1;
    console.log('GIFT', who(d), giftName, 'x' + count);
    send({ type: 'gift', name: who(d), giftName, count,
           diamonds: count * (Number(gift.diamondCount) || 1) });
  });
  live.on('disconnected', () => say('Disconnected. Press Connect to try again.'));
  live.on('error', e => console.log('TikTok error:', e.info || e.message || e));

  say('Connecting...');
  live.connect()
    .then(() => { if (stopped) live.disconnect(); else say('Connected to @' + username); })
    .catch(e => say('Could not connect: ' + (e.message || 'are you live?')));

  return () => { stopped = true; Promise.resolve(live.disconnect()).catch(() => {}); };
}
module.exports = { connect };
