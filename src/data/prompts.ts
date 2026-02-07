// Journaling prompts organized by theme
export interface JournalingPrompt {
  id: string;
  text: string;
  category: 'daily' | 'weekly' | 'deep' | 'scripture';
  theme?: string;
}

export const DAILY_PROMPTS: JournalingPrompt[] = [
  { id: 'd1', text: "What small moment today made you smile?", category: 'daily' },
  { id: 'd2', text: "Who is someone you're grateful to have in your life right now?", category: 'daily' },
  { id: 'd3', text: "What is one thing your body allowed you to do today?", category: 'daily' },
  { id: 'd4', text: "What meal or drink did you really enjoy recently?", category: 'daily' },
  { id: 'd5', text: "What made you laugh today?", category: 'daily' },
  { id: 'd6', text: "What's one comfort you often take for granted?", category: 'daily' },
  { id: 'd7', text: "What kind word or action did someone show you recently?", category: 'daily' },
  { id: 'd8', text: "What beauty in nature caught your eye today?", category: 'daily' },
  { id: 'd9', text: "What skill or talent are you thankful God gave you?", category: 'daily' },
  { id: 'd10', text: "What's one thing that went right today, even if small?", category: 'daily' },
  { id: 'd11', text: "What memory brings you joy every time you think of it?", category: 'daily' },
  { id: 'd12', text: "What's something in your home that makes life easier?", category: 'daily' },
  { id: 'd13', text: "Who made a positive difference in your day?", category: 'daily' },
  { id: 'd14', text: "What lesson did you learn recently that you're grateful for?", category: 'daily' },
  { id: 'd15', text: "What's a simple pleasure you enjoyed today?", category: 'daily' },
  { id: 'd16', text: "What freedom do you have that you're thankful for?", category: 'daily' },
  { id: 'd17', text: "What part of your morning routine brings you peace?", category: 'daily' },
  { id: 'd18', text: "What's one way God provided for you this week?", category: 'daily' },
  { id: 'd19', text: "What's a challenge you faced that made you stronger?", category: 'daily' },
  { id: 'd20', text: "What sound brings you comfort or happiness?", category: 'daily' },
  { id: 'd21', text: "What's one thing about your job/work you appreciate?", category: 'daily' },
  { id: 'd22', text: "Who would you thank if you could send one message right now?", category: 'daily' },
  { id: 'd23', text: "What season of life are you grateful to be in?", category: 'daily' },
  { id: 'd24', text: "What's the best thing that happened this week?", category: 'daily' },
  { id: 'd25', text: "What tradition or routine brings you joy?", category: 'daily' },
  { id: 'd26', text: "What's one way you saw God's faithfulness recently?", category: 'daily' },
  { id: 'd27', text: "What place makes you feel most at peace?", category: 'daily' },
  { id: 'd28', text: "What act of kindness did you witness today?", category: 'daily' },
  { id: 'd29', text: "What book, song, or verse has been meaningful to you lately?", category: 'daily' },
  { id: 'd30', text: "What's a prayer that was answered recently?", category: 'daily' },
  { id: 'd31', text: "What relationship has grown deeper this year?", category: 'daily' },
];

export const WEEKLY_PROMPTS: JournalingPrompt[] = [
  { id: 'w1', text: "Reflect on your week: what were three unexpected blessings?", category: 'weekly' },
  { id: 'w2', text: "How did you grow closer to God this week?", category: 'weekly' },
  { id: 'w3', text: "What was the hardest moment this week, and what good came from it?", category: 'weekly' },
  { id: 'w4', text: "Who impacted your life this week, and how?", category: 'weekly' },
  { id: 'w5', text: "What new thing did you discover or learn this week?", category: 'weekly' },
  { id: 'w6', text: "How were you able to bless others this week?", category: 'weekly' },
  { id: 'w7', text: "What moment this week would you want to relive?", category: 'weekly' },
  { id: 'w8', text: "What answered prayer can you celebrate from this week?", category: 'weekly' },
];

export const DEEP_PROMPTS: JournalingPrompt[] = [
  { id: 'dp1', text: "Write about a difficult season that led to unexpected growth.", category: 'deep' },
  { id: 'dp2', text: "Who shaped your faith, and what are you most thankful for about them?", category: 'deep' },
  { id: 'dp3', text: "What sacrifice has someone made for you that you'll never forget?", category: 'deep' },
  { id: 'dp4', text: "How has a past struggle become a current strength?", category: 'deep' },
  { id: 'dp5', text: "What legacy of faith are you grateful to have inherited or discovered?", category: 'deep' },
  { id: 'dp6', text: "Describe a moment when you felt God's presence most clearly.", category: 'deep' },
  { id: 'dp7', text: "What part of your testimony fills you with the most gratitude?", category: 'deep' },
  { id: 'dp8', text: "Who do you need to forgive, and what blessing might come from it?", category: 'deep' },
];

export const SCRIPTURE_PROMPTS: JournalingPrompt[] = [
  { id: 's1', text: "\"Give thanks to the Lord, for He is good\" (Psalm 107:1) — What is one way God has been good to you?", category: 'scripture' },
  { id: 's2', text: "\"Every good and perfect gift is from above\" (James 1:17) — What gift has God given you recently?", category: 'scripture' },
  { id: 's3', text: "\"The Lord is my shepherd, I lack nothing\" (Psalm 23:1) — How has God provided for your needs?", category: 'scripture' },
  { id: 's4', text: "\"Be still and know that I am God\" (Psalm 46:10) — What moment of peace are you thankful for?", category: 'scripture' },
  { id: 's5', text: "\"His mercies are new every morning\" (Lamentations 3:23) — What fresh mercy did you receive today?", category: 'scripture' },
  { id: 's6', text: "\"I can do all things through Christ\" (Philippians 4:13) — What has God empowered you to do?", category: 'scripture' },
  { id: 's7', text: "\"Cast your anxiety on Him\" (1 Peter 5:7) — What burden has God lifted from you?", category: 'scripture' },
  { id: 's8', text: "\"He makes all things work together for good\" (Romans 8:28) — How did something difficult become a blessing?", category: 'scripture' },
];

// Get today's prompt based on date
export function getTodayPrompt(): JournalingPrompt {
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  return DAILY_PROMPTS[dayOfYear % DAILY_PROMPTS.length];
}

// Get this week's prompt
export function getWeeklyPrompt(): JournalingPrompt {
  const weekOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / (86400000 * 7));
  return WEEKLY_PROMPTS[weekOfYear % WEEKLY_PROMPTS.length];
}

// Get a random deep reflection prompt
export function getDeepPrompt(): JournalingPrompt {
  return DEEP_PROMPTS[Math.floor(Math.random() * DEEP_PROMPTS.length)];
}

// Get a random scripture prompt
export function getScripturePrompt(): JournalingPrompt {
  return SCRIPTURE_PROMPTS[Math.floor(Math.random() * SCRIPTURE_PROMPTS.length)];
}
