const knownPlatforms = new Set([
  'instagram', 'инстаграм', 'инстаграмм', 'facebook', 'фейсбук', 'фэйсбук', 'fb',
  'vk', 'вк', 'вконтакте', 'vkontakte', 'youtube', 'ютуб', 'ютюб', 'twitter', 'твиттер', 'x', 'x.com',
  'linkedin', 'линкедин', 'reddit', 'реддит', 'pinterest', 'пинтерест', 'tumblr', 'тамблер',
  'myspace', 'майспейс', 'flickr', 'фликр', 'ask.fm', 'douban', 'twoo', 'vine', 'youku', 'weibo',
  'sina weibo', 'tencent weibo', 'qzone', 'qq', 'google+', 'google plus',
]);

export function socialDisplay(platform, identifier, { additional = false, index = '' } = {}) {
  const name = String(platform || '').trim();
  const handle = String(identifier || '').trim();
  const suffix = index ? ` (${index})` : '';
  if (!additional && knownPlatforms.has(name.toLocaleLowerCase())) {
    return { question: name + suffix, answer: handle };
  }
  return {
    question: (additional ? 'Additional Social Media' : 'Social Media') + suffix,
    answer: [name, handle].filter(Boolean).join('; '),
  };
}
