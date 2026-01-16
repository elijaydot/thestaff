import { VerseOfTheDay } from "@/types/gratitude";

export const GRATITUDE_VERSES: VerseOfTheDay[] = [
  {
    text: "Give thanks in all circumstances; for this is God's will for you in Christ Jesus.",
    reference: "1 Thessalonians 5:18"
  },
  {
    text: "Enter his gates with thanksgiving and his courts with praise; give thanks to him and praise his name.",
    reference: "Psalm 100:4"
  },
  {
    text: "Thanks be to God for his indescribable gift!",
    reference: "2 Corinthians 9:15"
  },
  {
    text: "I will give thanks to you, Lord, with all my heart; I will tell of all your wonderful deeds.",
    reference: "Psalm 9:1"
  },
  {
    text: "Let the peace of Christ rule in your hearts, since as members of one body you were called to peace. And be thankful.",
    reference: "Colossians 3:15"
  },
  {
    text: "Give thanks to the Lord, for he is good; his love endures forever.",
    reference: "Psalm 107:1"
  },
  {
    text: "Rejoice always, pray continually, give thanks in all circumstances.",
    reference: "1 Thessalonians 5:16-18"
  },
  {
    text: "I always thank my God for you because of his grace given you in Christ Jesus.",
    reference: "1 Corinthians 1:4"
  },
  {
    text: "Do not be anxious about anything, but in every situation, by prayer and petition, with thanksgiving, present your requests to God.",
    reference: "Philippians 4:6"
  },
  {
    text: "Let them give thanks to the Lord for his unfailing love and his wonderful deeds for mankind.",
    reference: "Psalm 107:8"
  },
  {
    text: "Every good and perfect gift is from above, coming down from the Father of the heavenly lights.",
    reference: "James 1:17"
  },
  {
    text: "The Lord is my strength and my shield; my heart trusts in him, and he helps me. My heart leaps for joy, and with my song I praise him.",
    reference: "Psalm 28:7"
  },
  {
    text: "I will praise God's name in song and glorify him with thanksgiving.",
    reference: "Psalm 69:30"
  },
  {
    text: "Let us come before him with thanksgiving and extol him with music and song.",
    reference: "Psalm 95:2"
  },
  {
    text: "Devote yourselves to prayer, being watchful and thankful.",
    reference: "Colossians 4:2"
  },
  {
    text: "And whatever you do, whether in word or deed, do it all in the name of the Lord Jesus, giving thanks to God the Father through him.",
    reference: "Colossians 3:17"
  },
  {
    text: "Praise the Lord. Give thanks to the Lord, for he is good; his love endures forever.",
    reference: "Psalm 106:1"
  },
  {
    text: "Through Jesus, therefore, let us continually offer to God a sacrifice of praise—the fruit of lips that openly profess his name.",
    reference: "Hebrews 13:15"
  },
  {
    text: "But thanks be to God! He gives us the victory through our Lord Jesus Christ.",
    reference: "1 Corinthians 15:57"
  },
  {
    text: "Giving thanks always and for everything to God the Father in the name of our Lord Jesus Christ.",
    reference: "Ephesians 5:20"
  },
  {
    text: "The Lord has done great things for us, and we are filled with joy.",
    reference: "Psalm 126:3"
  },
  {
    text: "Bless the Lord, O my soul, and forget not all his benefits.",
    reference: "Psalm 103:2"
  },
  {
    text: "Oh give thanks to the Lord; call upon his name; make known his deeds among the peoples!",
    reference: "1 Chronicles 16:8"
  },
  {
    text: "I thank my God every time I remember you.",
    reference: "Philippians 1:3"
  },
  {
    text: "Give thanks to the God of heaven. His love endures forever.",
    reference: "Psalm 136:26"
  },
  {
    text: "Therefore, since we are receiving a kingdom that cannot be shaken, let us be thankful.",
    reference: "Hebrews 12:28"
  },
  {
    text: "How abundant are the good things that you have stored up for those who fear you.",
    reference: "Psalm 31:19"
  },
  {
    text: "The Lord is my shepherd; I shall not want.",
    reference: "Psalm 23:1"
  },
  {
    text: "Surely goodness and mercy shall follow me all the days of my life.",
    reference: "Psalm 23:6"
  },
  {
    text: "Your rod and your staff, they comfort me.",
    reference: "Psalm 23:4"
  }
];

export const ENCOURAGING_MESSAGES = [
  "Your staff is taking shape!",
  "God's faithfulness is evident in your journey",
  "Each mark is a testimony",
  "The Shepherd is pleased with your thanksgiving",
  "Your gratitude honors Him",
  "What a beautiful record of grace",
  "Another blessing counted!",
  "Your heart of thanks delights the Father",
];

export const EMPTY_STATE_MESSAGES = {
  firstEntry: "Begin your journey of gratitude",
  noEntriesToday: "What has the Shepherd provided today?",
  brokenStreak: "Even shepherds rest. Welcome back to your journey.",
};

export function getVerseOfTheDay(): VerseOfTheDay {
  const today = new Date();
  const dayOfYear = Math.floor(
    (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000
  );
  return GRATITUDE_VERSES[dayOfYear % GRATITUDE_VERSES.length];
}

export function getRandomEncouragement(): string {
  return ENCOURAGING_MESSAGES[Math.floor(Math.random() * ENCOURAGING_MESSAGES.length)];
}
