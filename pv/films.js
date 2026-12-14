// Publish only after media/<id>.mp4, .jpg, .zh.vtt and .en.vtt have passed a playback check.
// An item with no published date is a noninteractive preview. Future categories appear
// in the filter bar when their first film is added. Entries may override the default paths.
window.LexoriaCinema = {
  categories: {
    world: '世界观', game: '玩法', cast: '角色群像', intro: '序章',
    character: '角色专属', chapter: '剧情章节', update: '版本更新', event: '活动宣传'
  },
  films: [
    {
      id: 'recall', category: 'game', serial: 'PV 04', title: '记住这个词', english: 'Remember This Word',
      kind: '竖屏玩法短片', published: '2026-12-14', seconds: 38,
      portrait: true, poster: 'media/recall-portrait.jpg',
      hook: '当世界遗忘了文字，\n你还会记得哪个词？',
      desc: '跟着一张 read 词卡踏入萤露林。认出词义，唤起曙光壁垒，再用一句英语释放奥义。'
    },
    {
      id: 'world', category: 'world', serial: 'PV 01', title: '万言之初', english: 'The First Word',
      kind: '世界观剧情 PV', published: '2026-12-14', seconds: 100,
      hook: '如果世界终将遗忘一切，\n你还愿意记住什么？',
      desc: '第一枚文字点燃了火焰，也照亮了词界。直到天幕裂开，人们开始逐个忘记熟悉的名字。'
    },
    {
      id: 'game', category: 'game', serial: 'PV 02', title: '以词为刃', english: 'Words as Blades',
      kind: '实机玩法 PV', published: '2026-12-14', seconds: 70,
      hook: '下一张词卡，是反击的契机，\n还是一句奥义的开头？',
      desc: '从撕开词卡包到踏上分岔路，看一场真实的爬塔冒险。联动元素，收集道具，用完整的句子释放奥义。'
    },
    {
      id: 'cast', category: 'cast', serial: 'PV 03', title: '命运的回响', english: 'Echoes of Fate',
      kind: '角色群像 PV', published: '2026-12-14', seconds: 50,
      hook: '同一座塔，三条不同的路。',
      desc: '博识者标记群星，速记法师回拨时间，圣词誓者筑起壁垒。三人各有专长，也都能驾驭七种元素。'
    },
    {
      id: 'intro', category: 'intro', serial: 'PROLOGUE', title: '游戏序章', english: 'Prologue',
      kind: '开场短片', published: '2026-12-14', seconds: 15,
      hook: '文字有尽，回响无终。',
      voice: {
        mp4: 'media/intro-voice-a.mp4',
        tracks: {zh:'media/intro-voice-a.zh.vtt', en:'media/intro-voice-a.en.vtt'},
        credit: 'A 版 · 空灵女声 · AI 合成旁白（Kokoro 中文音色）',
      },
      desc: '从金色文字诞生，到你在废墟中睁开双眼。重温进入游戏前的十五秒。'
    }
  ]
};
