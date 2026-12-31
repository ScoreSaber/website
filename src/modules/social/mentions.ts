export interface Mention {
   id: string;
   name: string;
}

const MENTION_TOKEN = /<@(\d+)>/g;
const MENTION_QUERY = /(?:^|\s)@([^\s@][^@\n]{2,31})$/u;

export function mentionsToText(content: string, mentions: Mention[]) {
   return content.replace(MENTION_TOKEN, (token, id) => {
      const mention = mentions.find((player) => player.id === id);
      return mention ? `@${mention.name}` : token;
   });
}

export function textToMentions(text: string, mentions: Mention[]) {
   return [...mentions]
      .sort((left, right) => right.name.length - left.name.length)
      .reduce((content, { id, name }) => content.replaceAll(`@${name}`, `<@${id}>`), text);
}

export function getMentionQuery(textBeforeCaret: string, mentions: Mention[]) {
   const query = MENTION_QUERY.exec(textBeforeCaret)?.[1];
   if (query === undefined || mentions.some(({ name }) => query.startsWith(name))) return null;
   return query;
}
