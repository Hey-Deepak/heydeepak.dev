// What Buddy knows on the home page: a few answers Deepak wrote down. The real Buddy is not on this page.
const ANSWERS = [
  {on: /(real|chatgpt|claude|llm|gpt|human|robot|\bbot\b|\bai\?)/, say: 'The real Buddy runs on Deepak’s own computer. This one is small. It only knows the answers Deepak wrote down.'},
  {on: /(who are you|your name|buddy)/, say: 'I’m Deepak’s personal assistant. You talk to me on the phone, and I run a team of AI agents on the computer.'},
  {on: /(hir(e|ing)|\bjobs?\b|freelance)/, scene: 'contact', say: 'That one is for Deepak. Write, and a person answers you.'},
  {on: /(contact|e-?mail|\bcall\b|meet|reach|write to)/, scene: 'contact'},
  {on: /(sdk|\bios\b|flutter|react|javascript|\bweb\b|\bcore\b|rust|webrtc)/, scene: 'core'},
  {on: /(night|repair|heal|sleep|improve)/, scene: 'night'},
  {on: /(agent|factory|plan|approve|team)/, scene: 'factory'},
  {on: /(article|blog|stories|to read)/, say: 'They’re under Articles, at the top. You can ask there too, and I bring you to the right line.'},
  {on: /(experience|years|android|kotlin|resume|\bcv\b|work)/, say: '6+ years of Android. At Ubuy, Deepak’s work reached 3 million+ shoppers. Now it’s the SDKs at VideoSDK. The rest is under Work.'},
  {on: /(deepak|who is|about|boss)/, say: '6+ years of Android, and now the lead for six SDKs at VideoSDK. And I’m Deepak’s own project.'},
  {on: /(matrix|rain|letters|hindi|design|website)/, say: 'The rain is Hindi letters and code. And the face is only letters too. Touch it.'},
  {on: /(joke|funny|laugh|story)/, say: 'I once wrote a diary, and my memory got worse. My notes about the exam were in the way of the exam.'},
  {on: /\b(thanks|thank you|bye|cool|nice|wow)\b/, say: 'Anytime. I’m always here.'},
  {on: /\b(hi|hello|hey|namaste|hola)\b/, say: 'Namaste. Nice that you talk to me first, and not to Deepak.'},
];
const NO_IDEA = {say: 'I don’t know that one. Deepak does.'};

/** What Buddy says ([say]), and the scene that shows it ([scene]); either may be missing. */
export const answerTo = (question) => ANSWERS.find(({on}) => on.test(question.toLowerCase())) ?? NO_IDEA;
