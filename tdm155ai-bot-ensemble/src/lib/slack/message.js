// A message event's interesting fields move under .message when the subtype is
// message_changed; every bot used to re-derive this. Normalize once, dispatch
// the result.
export function normalizeMessageEvent(event) {
  const message = event.subtype === "message_changed" ? event.message : event;
  return {
    message,
    channelId: event.channel ?? message?.channel,
    messageTs: message?.ts,
    threadTs: message?.thread_ts ?? message?.ts,
    files: message?.files ?? [],
  };
}
