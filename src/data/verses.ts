import { VerseOfTheDay } from "@/types/gratitude";

// Bible versions with their verse texts
export type BibleVersion = "ESV" | "NIV" | "KJV" | "NKJV" | "NLT" | "NASB" | "MSG" | "AMP" | "AMPC" | "TPT";

interface VerseData {
  reference: string;
  versions: Partial<Record<BibleVersion, string>>;
}

export const GRATITUDE_VERSES_DATA: VerseData[] = [
  {
    reference: "1 Thessalonians 5:18",
    versions: {
      ESV: "Give thanks in all circumstances; for this is the will of God in Christ Jesus for you.",
      NIV: "Give thanks in all circumstances; for this is God's will for you in Christ Jesus.",
      KJV: "In every thing give thanks: for this is the will of God in Christ Jesus concerning you.",
      NKJV: "In everything give thanks; for this is the will of God in Christ Jesus for you.",
      NLT: "Be thankful in all circumstances, for this is God's will for you who belong to Christ Jesus.",
      NASB: "In everything give thanks; for this is the will of God for you in Christ Jesus.",
      MSG: "Thank God no matter what happens. This is the way God wants you who belong to Christ Jesus to live.",
      AMP: "In every situation [no matter what the circumstances] be thankful and continually give thanks to God; for this is the will of God for you in Christ Jesus.",
      AMPC: "Thank [God] in everything [no matter what the circumstances may be, be thankful and give thanks], for this is the will of God for you [who are] in Christ Jesus.",
      TPT: "And in the midst of everything be always giving thanks, for this is God's perfect plan for you in Christ Jesus."
    }
  },
  {
    reference: "Psalm 100:4",
    versions: {
      ESV: "Enter his gates with thanksgiving, and his courts with praise! Give thanks to him; bless his name!",
      NIV: "Enter his gates with thanksgiving and his courts with praise; give thanks to him and praise his name.",
      KJV: "Enter into his gates with thanksgiving, and into his courts with praise: be thankful unto him, and bless his name.",
      NKJV: "Enter into His gates with thanksgiving, And into His courts with praise. Be thankful to Him, and bless His name.",
      NLT: "Enter his gates with thanksgiving; go into his courts with praise. Give thanks to him and praise his name.",
      NASB: "Enter His gates with thanksgiving And His courtyards with praise. Give thanks to Him, bless His name.",
      MSG: "Enter with the password: 'Thank you!' Make yourselves at home, talking praise. Thank him. Worship him.",
      AMP: "Enter His gates with a song of thanksgiving And His courts with praise. Be thankful to Him, bless and praise His name.",
      AMPC: "Enter into His gates with thanksgiving and a thank offering and into His courts with praise! Be thankful and say so to Him, bless and affectionately praise His name!",
      TPT: "You can pass through his open gates with the password of praise. Come right into his presence with thanksgiving. Come bring your thank offering to him and affectionately bless his beautiful name!"
    }
  },
  {
    reference: "2 Corinthians 9:15",
    versions: {
      ESV: "Thanks be to God for his inexpressible gift!",
      NIV: "Thanks be to God for his indescribable gift!",
      KJV: "Thanks be unto God for his unspeakable gift.",
      NKJV: "Thanks be to God for His indescribable gift!",
      NLT: "Thank God for this gift too wonderful for words!",
      NASB: "Thanks be to God for His indescribable gift!",
      MSG: "Thank God for this gift, his gift. No language can praise it enough!",
      AMP: "Now thanks be to God for His indescribable gift [which is precious beyond words]!",
      AMPC: "Now thanks be to God for His Gift, [precious] beyond telling [His indescribable, inexpressible, free Gift]!",
      TPT: "Praise God for this gift, his gift of grace, more than words can tell!"
    }
  },
  {
    reference: "Psalm 9:1",
    versions: {
      ESV: "I will give thanks to the Lord with my whole heart; I will recount all of your wonderful deeds.",
      NIV: "I will give thanks to you, Lord, with all my heart; I will tell of all your wonderful deeds.",
      KJV: "I will praise thee, O Lord, with my whole heart; I will shew forth all thy marvellous works.",
      NKJV: "I will praise You, O Lord, with my whole heart; I will tell of all Your marvelous works.",
      NLT: "I will praise you, Lord, with all my heart; I will tell of all the marvelous things you have done.",
      NASB: "I will give thanks to the Lord with all my heart; I will tell of all Your wonders.",
      MSG: "I'm thanking you, God, from a full heart, I'm writing the book on your wonders.",
      AMP: "I will give thanks and praise to the Lord, with all my heart; I will tell aloud all Your wonders and marvelous deeds.",
      AMPC: "I will praise You, O Lord, with my whole heart; I will show forth (recount and tell aloud) all Your marvelous works and wonderful deeds!",
      TPT: "Lord, I will thank you with all my heart. I will tell everyone of the amazing things you have done."
    }
  },
  {
    reference: "Colossians 3:15",
    versions: {
      ESV: "And let the peace of Christ rule in your hearts, to which indeed you were called in one body. And be thankful.",
      NIV: "Let the peace of Christ rule in your hearts, since as members of one body you were called to peace. And be thankful.",
      KJV: "And let the peace of God rule in your hearts, to the which also ye are called in one body; and be ye thankful.",
      NKJV: "And let the peace of God rule in your hearts, to which also you were called in one body; and be thankful.",
      NLT: "And let the peace that comes from Christ rule in your hearts. For as members of one body you are called to live in peace. And always be thankful.",
      NASB: "Let the peace of Christ, to which you were indeed called in one body, rule in your hearts; and be thankful.",
      MSG: "Let the peace of Christ keep you in tune with each other, in step with each other. None of this going off and doing your own thing. And cultivate thankfulness.",
      AMP: "Let the peace of Christ [the inner calm of one who walks daily with Him] be the controlling factor in your hearts [deciding and settling questions that arise]. To this peace indeed you were called as members in one body [of believers]. And be thankful [to God always].",
      AMPC: "And let the peace (soul harmony which comes) from Christ rule (act as umpire continually) in your hearts [deciding and settling with finality all questions that arise in your minds, in that peaceful state] to which as [members of Christ's] one body you were also called [to live]. And be thankful (appreciative), [giving praise to God always].",
      TPT: "Let your heart be always guided by the peace of the Anointed One, who called you to peace as part of his one body. And always be thankful."
    }
  },
  {
    reference: "Psalm 107:1",
    versions: {
      ESV: "Oh give thanks to the Lord, for he is good, for his steadfast love endures forever!",
      NIV: "Give thanks to the Lord, for he is good; his love endures forever.",
      KJV: "O give thanks unto the Lord, for he is good: for his mercy endureth for ever.",
      NKJV: "Oh, give thanks to the Lord, for He is good! For His mercy endures forever.",
      NLT: "Give thanks to the Lord, for he is good! His faithful love endures forever.",
      NASB: "Oh give thanks to the Lord, for He is good, For His mercy is everlasting.",
      MSG: "Oh, thank God—he's so good! His love never runs out.",
      AMP: "O give thanks to the Lord, for He is good; For His compassion and lovingkindness endure forever!",
      AMPC: "O give thanks to the Lord, for He is good; for His mercy and loving-kindness endure forever!",
      TPT: "Let everyone give all their praise and thanks to the Lord! Here's why—he's better than anyone could ever imagine. Yes, he's always and forever kind, for his tender love endures for all eternity!"
    }
  },
  {
    reference: "Philippians 4:6",
    versions: {
      ESV: "Do not be anxious about anything, but in everything by prayer and supplication with thanksgiving let your requests be made known to God.",
      NIV: "Do not be anxious about anything, but in every situation, by prayer and petition, with thanksgiving, present your requests to God.",
      KJV: "Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.",
      NKJV: "Be anxious for nothing, but in everything by prayer and supplication, with thanksgiving, let your requests be made known to God.",
      NLT: "Don't worry about anything; instead, pray about everything. Tell God what you need, and thank him for all he has done.",
      NASB: "Do not be anxious about anything, but in everything by prayer and pleading with thanksgiving let your requests be made known to God.",
      MSG: "Don't fret or worry. Instead of worrying, pray. Let petitions and praises shape your worries into prayers, letting God know your concerns.",
      AMP: "Do not be anxious or worried about anything, but in everything [every circumstance and situation] by prayer and petition with thanksgiving, continue to make your [specific] requests known to God.",
      AMPC: "Do not fret or have any anxiety about anything, but in every circumstance and in everything, by prayer and petition (definite requests), with thanksgiving, continue to make your wants known to God.",
      TPT: "Don't be pulled in different directions or worried about a thing. Be saturated in prayer throughout each day, offering your faith-filled requests before God with overflowing gratitude. Tell him every detail of your life."
    }
  },
  {
    reference: "James 1:17",
    versions: {
      ESV: "Every good gift and every perfect gift is from above, coming down from the Father of lights, with whom there is no variation or shadow due to change.",
      NIV: "Every good and perfect gift is from above, coming down from the Father of the heavenly lights, who does not change like shifting shadows.",
      KJV: "Every good gift and every perfect gift is from above, and cometh down from the Father of lights, with whom is no variableness, neither shadow of turning.",
      NKJV: "Every good gift and every perfect gift is from above, and comes down from the Father of lights, with whom there is no variation or shadow of turning.",
      NLT: "Whatever is good and perfect is a gift coming down to us from God our Father, who created all the lights in the heavens. He never changes or casts a shifting shadow.",
      NASB: "Every good thing given and every perfect gift is from above, coming down from the Father of lights, with whom there is no variation or shifting shadow.",
      MSG: "Every desirable and beneficial gift comes out of heaven. The gifts are rivers of light cascading down from the Father of Light.",
      AMP: "Every good thing given and every perfect gift is from above; it comes down from the Father of lights [the Creator and Sustainer of the heavens], in whom there is no variation [no rising or setting] or shadow cast by His turning [for He is perfect and never changes].",
      AMPC: "Every good gift and every perfect (free, large, full) gift is from above; it comes down from the Father of all [that gives] light, in [the shining of] Whom there can be no variation [rising or setting] or shadow cast by His turning [as in an eclipse].",
      TPT: "Every gift God freely gives us is good and perfect, streaming down from the Father of lights, who shines from the heavens with no hidden shadow or darkness and is never subject to change."
    }
  },
  {
    reference: "Psalm 28:7",
    versions: {
      ESV: "The Lord is my strength and my shield; in him my heart trusts, and I am helped; my heart exults, and with my song I give thanks to him.",
      NIV: "The Lord is my strength and my shield; my heart trusts in him, and he helps me. My heart leaps for joy, and with my song I praise him.",
      KJV: "The Lord is my strength and my shield; my heart trusted in him, and I am helped: therefore my heart greatly rejoiceth; and with my song will I praise him.",
      NKJV: "The Lord is my strength and my shield; My heart trusted in Him, and I am helped; Therefore my heart greatly rejoices, And with my song I will praise Him.",
      NLT: "The Lord is my strength and shield. I trust him with all my heart. He helps me, and my heart is filled with joy. I burst out in songs of thanksgiving.",
      NASB: "The Lord is my strength and my shield; My heart trusts in Him, and I am helped; Therefore my heart triumphs, And with my song I shall thank Him.",
      MSG: "God is my strength, God is also my shield. I trusted him with all my heart. He helped me, so I'm celebrating! With all my song I thank him.",
      AMP: "The Lord is my strength and my [impenetrable] shield; My heart trusts [with unwavering confidence] in Him, and I am helped; Therefore my heart greatly rejoices, And with my song I shall thank Him and praise Him.",
      AMPC: "The Lord is my Strength and my [impenetrable] Shield; my heart trusts in, relies on, and confidently leans on Him, and I am helped; therefore my heart greatly rejoices, and with my song will I praise Him.",
      TPT: "Lord, you are my strength and shield, and I trust in you with all my heart. My joyous heart explodes with praise and with a melody of love I will sing to you!"
    }
  },
  {
    reference: "Psalm 23:1",
    versions: {
      ESV: "The Lord is my shepherd; I shall not want.",
      NIV: "The Lord is my shepherd, I lack nothing.",
      KJV: "The Lord is my shepherd; I shall not want.",
      NKJV: "The Lord is my shepherd; I shall not want.",
      NLT: "The Lord is my shepherd; I have all that I need.",
      NASB: "The Lord is my shepherd, I will not be in need.",
      MSG: "God, my shepherd! I don't need a thing.",
      AMP: "The Lord is my Shepherd [to feed, to guide and to shield me], I shall not want.",
      AMPC: "The Lord is my Shepherd [to feed, guide, and shield me], I shall not lack.",
      TPT: "The Lord is my best friend and my shepherd. I always have more than enough."
    }
  },
  {
    reference: "Psalm 23:4",
    versions: {
      ESV: "Even though I walk through the valley of the shadow of death, I will fear no evil, for you are with me; your rod and your staff, they comfort me.",
      NIV: "Even though I walk through the darkest valley, I will fear no evil, for you are with me; your rod and your staff, they comfort me.",
      KJV: "Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.",
      NKJV: "Yea, though I walk through the valley of the shadow of death, I will fear no evil; For You are with me; Your rod and Your staff, they comfort me.",
      NLT: "Even when I walk through the darkest valley, I will not be afraid, for you are close beside me. Your rod and your staff protect and comfort me.",
      NASB: "Even though I walk through the valley of the shadow of death, I fear no evil, for You are with me; Your rod and Your staff, they comfort me.",
      MSG: "Even when the way goes through Death Valley, I'm not afraid when you walk at my side. Your trusty shepherd's crook makes me feel secure.",
      AMP: "Even though I walk through the [sunless] valley of the shadow of death, I fear no evil, for You are with me; Your rod [to protect] and Your staff [to guide], they comfort and console me.",
      AMPC: "Yes, though I walk through the [deep, sunless] valley of the shadow of death, I will fear or dread no evil, for You are with me; Your rod [to protect] and Your staff [to guide], they comfort me.",
      TPT: "Lord, even when your path takes me through the valley of deepest darkness, fear will never conquer me, for you already have! You remain close to me and lead me through it all the way. Your authority is my strength and my peace. The comfort of your love takes away my fear. I'll never be lonely, for you are near."
    }
  },
  {
    reference: "Colossians 3:17",
    versions: {
      ESV: "And whatever you do, in word or deed, do everything in the name of the Lord Jesus, giving thanks to God the Father through him.",
      NIV: "And whatever you do, whether in word or deed, do it all in the name of the Lord Jesus, giving thanks to God the Father through him.",
      KJV: "And whatsoever ye do in word or deed, do all in the name of the Lord Jesus, giving thanks to God and the Father by him.",
      NKJV: "And whatever you do in word or deed, do all in the name of the Lord Jesus, giving thanks to God the Father through Him.",
      NLT: "And whatever you do or say, do it as a representative of the Lord Jesus, giving thanks through him to God the Father.",
      NASB: "Whatever you do in word or deed, do everything in the name of the Lord Jesus, giving thanks through Him to God the Father.",
      MSG: "Let every detail in your lives—words, actions, whatever—be done in the name of the Master, Jesus, thanking God the Father every step of the way.",
      AMP: "Whatever you do [no matter what it is] in word or deed, do everything in the name of the Lord Jesus [and in dependence on Him], giving thanks to God the Father through Him.",
      AMPC: "And whatever you do [no matter what it is] in word or deed, do everything in the name of the Lord Jesus and in [dependence upon] His Person, giving praise to God the Father through Him.",
      TPT: "Let every activity of your lives and every word that comes from your lips be drenched with the beauty of our Lord Jesus, the Anointed One. And bring your constant praise to God the Father because of what Christ has done for you!"
    }
  },
  {
    reference: "Ephesians 5:20",
    versions: {
      ESV: "Giving thanks always and for everything to God the Father in the name of our Lord Jesus Christ.",
      NIV: "Always giving thanks to God the Father for everything, in the name of our Lord Jesus Christ.",
      KJV: "Giving thanks always for all things unto God and the Father in the name of our Lord Jesus Christ.",
      NKJV: "Giving thanks always for all things to God the Father in the name of our Lord Jesus Christ.",
      NLT: "And give thanks for everything to God the Father in the name of our Lord Jesus Christ.",
      NASB: "Always giving thanks for all things in the name of our Lord Jesus Christ to our God and Father.",
      MSG: "Sing songs from your heart to Christ. Sing praises over everything, any excuse for a song to God the Father in the name of our Master, Jesus Christ.",
      AMP: "Always giving thanks to God the Father for all things, in the name of our Lord Jesus Christ.",
      AMPC: "At all times and for everything giving thanks in the name of our Lord Jesus Christ to God the Father.",
      TPT: "Always give thanks to Father God for every person he brings into your life in the name of our Lord Jesus Christ."
    }
  },
  {
    reference: "Psalm 103:2",
    versions: {
      ESV: "Bless the Lord, O my soul, and forget not all his benefits.",
      NIV: "Praise the Lord, my soul, and forget not all his benefits.",
      KJV: "Bless the Lord, O my soul, and forget not all his benefits.",
      NKJV: "Bless the Lord, O my soul, And forget not all His benefits.",
      NLT: "Let all that I am praise the Lord; may I never forget the good things he does for me.",
      NASB: "Bless the Lord, O my soul, And forget none of His benefits.",
      MSG: "O my soul, bless God, don't forget a single blessing!",
      AMP: "Bless and affectionately praise the Lord, O my soul, And do not forget any of His benefits.",
      AMPC: "Bless (affectionately, gratefully praise) the Lord, O my soul, and forget not [one of] all His benefits.",
      TPT: "I will forever praise the Lord, for he is so good! I cannot forget all the miracles of kindness he has done for me."
    }
  },
  {
    reference: "1 Chronicles 16:34",
    versions: {
      ESV: "Oh give thanks to the Lord, for he is good; for his steadfast love endures forever!",
      NIV: "Give thanks to the Lord, for he is good; his love endures forever.",
      KJV: "O give thanks unto the Lord; for he is good; for his mercy endureth for ever.",
      NKJV: "Oh, give thanks to the Lord, for He is good! For His mercy endures forever.",
      NLT: "Give thanks to the Lord, for he is good! His faithful love endures forever.",
      NASB: "Oh give thanks to the Lord, for He is good; For His lovingkindness is everlasting.",
      MSG: "Give thanks to God—he is good and his love never quits.",
      AMP: "O give thanks to the Lord, for He is good; For His lovingkindness endures forever.",
      AMPC: "O give thanks to the Lord, for He is good; for His mercy and loving-kindness endure forever!",
      TPT: "O give thanks to the Lord, for he is good; for his mercy endures forever!"
    }
  },
  {
    reference: "Psalm 34:1",
    versions: {
      ESV: "I will bless the Lord at all times; his praise shall continually be in my mouth.",
      NIV: "I will extol the Lord at all times; his praise will always be on my lips.",
      KJV: "I will bless the Lord at all times: his praise shall continually be in my mouth.",
      NKJV: "I will bless the Lord at all times; His praise shall continually be in my mouth.",
      NLT: "I will praise the Lord at all times. I will constantly speak his praises.",
      NASB: "I will bless the Lord at all times; His praise shall continually be in my mouth.",
      MSG: "I bless God every chance I get; my lungs expand with his praise.",
      AMP: "I will bless the Lord at all times; His praise shall continually be in my mouth.",
      AMPC: "I will bless the Lord at all times; His praise shall continually be in my mouth.",
      TPT: "Lord! I'm bursting with joy over what you've done for me! My lips are full of perpetual praise."
    }
  },
  {
    reference: "Psalm 118:1",
    versions: {
      ESV: "Oh give thanks to the Lord, for he is good; for his steadfast love endures forever!",
      NIV: "Give thanks to the Lord, for he is good; his love endures forever.",
      KJV: "O give thanks unto the Lord; for he is good: because his mercy endureth for ever.",
      NKJV: "Oh, give thanks to the Lord, for He is good! For His mercy endures forever.",
      NLT: "Give thanks to the Lord, for he is good! His faithful love endures forever.",
      NASB: "Give thanks to the Lord, for He is good; For His lovingkindness is everlasting.",
      MSG: "Thank God because he's good, because his love never quits.",
      AMP: "O give thanks to the Lord, for He is good; For His lovingkindness endures forever.",
      AMPC: "O give thanks to the Lord, for He is good; for His mercy and loving-kindness endure forever!",
      TPT: "Keep on giving your thanks to God, for he is so good! His constant, tender love lasts forever!"
    }
  },
  {
    reference: "Hebrews 12:28",
    versions: {
      ESV: "Therefore let us be grateful for receiving a kingdom that cannot be shaken, and thus let us offer to God acceptable worship, with reverence and awe.",
      NIV: "Therefore, since we are receiving a kingdom that cannot be shaken, let us be thankful, and so worship God acceptably with reverence and awe.",
      KJV: "Wherefore we receiving a kingdom which cannot be moved, let us have grace, whereby we may serve God acceptably with reverence and godly fear.",
      NKJV: "Therefore, since we are receiving a kingdom which cannot be shaken, let us have grace, by which we may serve God acceptably with reverence and godly fear.",
      NLT: "Since we are receiving a Kingdom that is unshakable, let us be thankful and please God by worshiping him with holy fear and awe.",
      NASB: "Therefore, since we receive a kingdom which cannot be shaken, let’s show gratitude, by which we may offer to God an acceptable service with reverence and awe.",
      MSG: "Do you see what we've got? An unshakable kingdom! And do you see how thankful we must be? Not only thankful, but brimming with worship, deeply reverent before God.",
      AMP: "Therefore, since we receive a kingdom which cannot be shaken, let us show gratitude, and offer to God pleasing service and acceptable worship with reverence and awe.",
      AMPC: "Let us therefore, receiving a kingdom that is firm and stable and cannot be shaken, offer to God pleasing service and acceptable worship, with modesty and pious care and godly fear and awe.",
      TPT: "Since we are receiving our rights to an unshakable kingdom we should be extremely thankful and offer God the purest worship that delights his heart as we lay down our lives in absolute surrender, filled with awe."
    }
  },
  {
    reference: "Psalm 95:2",
    versions: {
      ESV: "Let us come into his presence with thanksgiving; let us make a joyful noise to him with songs of praise!",
      NIV: "Let us come before him with thanksgiving and extol him with music and song.",
      KJV: "Let us come before his presence with thanksgiving, and make a joyful noise unto him with psalms.",
      NKJV: "Let us come before His presence with thanksgiving; Let us shout joyfully to Him with psalms.",
      NLT: "Let us come to him with thanksgiving. Let us sing psalms of praise to him.",
      NASB: "Let’s come before His presence with a song of thanksgiving; Let’s shout joyfully to Him in songs.",
      MSG: "Let's march into his presence singing praises, lifting the rafters with our hymns!",
      AMP: "Let us come before His presence with a song of thanksgiving; Let us shout joyfully to Him with songs.",
      AMPC: "Let us come before His presence with thanksgiving; let us make a joyful noise to Him with songs of praise!",
      TPT: "We can pass through his open gates with the password of praise. Come right into his presence with thanksgiving."
    }
  },
  {
    reference: "Isaiah 12:4",
    versions: {
      ESV: "And you will say in that day: 'Give thanks to the Lord, call upon his name, make known his deeds among the peoples, proclaim that his name is exalted.'",
      NIV: "In that day you will say: 'Give thanks to the Lord, call on his name; make known among the nations what he has done, and proclaim that his name is exalted.'",
      KJV: "And in that day shall ye say, Praise the Lord, call upon his name, declare his doings among the people, make mention that his name is exalted.",
      NKJV: "And in that day you will say: 'Praise the Lord, call upon His name; Declare His deeds among the peoples, Make mention that His name is exalted.'",
      NLT: "In that wonderful day you will sing: 'Thank the Lord! Praise his name! Tell the nations what he has done. Let them know how mighty he is!'",
      NASB: "And on that day you will say, 'Give thanks to the Lord, call on His name. Make known His deeds among the peoples; Make them remember that His name is exalted.'",
      MSG: "And you'll say in that day, 'Give thanks to God. Call out his name. Ask him anything! Shout to the nations, tell them what he's done, spread the news of his great reputation!'",
      AMP: "And in that day you will say, 'Give thanks to the Lord, call on His name. Make His deeds known among the peoples; Proclaim that His name is exalted.'",
      AMPC: "And in that day you will say, Give thanks to the Lord, call upon His name and by means of His name [in solemn prayer]; declare and make known His deeds among the peoples of the earth, proclaim that His name is exalted!",
      TPT: "And in that day you will say, 'Give thanks to Yahweh! Call on his name! Make known his mighty deeds among the nations! Make them remember that his name is exalted!'"
    }
  },
  {
    reference: "Philemon 1:4",
    versions: {
      ESV: "I thank my God always when I remember you in my prayers.",
      NIV: "I always thank my God as I remember you in my prayers.",
      KJV: "I thank my God, making mention of thee always in my prayers.",
      NKJV: "I thank my God, making mention of you always in my prayers.",
      NLT: "I always thank my God when I pray for you.",
      NASB: "I thank my God always, making mention of you in my prayers.",
      MSG: "Every time your name comes up in my prayers, I say, 'Oh, thank you, God!'",
      AMP: "I thank my God always, making mention of you in my prayers.",
      AMPC: "I give thanks to my God for you always, making mention of you in my prayers.",
      TPT: "I am always thanking my God when I pray for you."
    }
  },
  {
    reference: "Psalm 147:7",
    versions: {
      ESV: "Sing to the Lord with thanksgiving; make melody to our God on the lyre!",
      NIV: "Sing to the Lord with grateful praise; make music to our God on the harp.",
      KJV: "Sing unto the Lord with thanksgiving; sing praise upon the harp unto our God.",
      NKJV: "Sing to the Lord with thanksgiving; Sing praises on the harp to our God.",
      NLT: "Sing out your thanks to the Lord; sing praises to our God with a harp.",
      NASB: "Sing to the Lord with thanksgiving; Sing praises to our God on the lyre.",
      MSG: "Sing to God a thanksgiving hymn, play the harp for our God.",
      AMP: "Sing to the Lord with thanksgiving; Sing praises to our God on the lyre.",
      AMPC: "Sing to the Lord with thanksgiving; sing praises to our God on the lyre or harp.",
      TPT: "Break out with a song of thanksgiving to the Lord! Sing your praise with music to our God."
    }
  },
  {
    reference: "Psalm 30:4",
    versions: {
      ESV: "Sing praises to the Lord, O you his saints, and give thanks to his holy name.",
      NIV: "Sing the praises of the Lord, you his faithful people; praise his holy name.",
      KJV: "Sing unto the Lord, O ye saints of his, and give thanks at the remembrance of his holiness.",
      NKJV: "Sing praise to the Lord, You saints of His, And give thanks at the remembrance of His holy name.",
      NLT: "Sing to the Lord, all you godly ones! Praise his holy name.",
      NASB: "Sing praise to the Lord, you His godly ones, And give thanks to His holy name.",
      MSG: "All you saints! Sing your hearts out to God! Thank him to his face!",
      AMP: "Sing praise to the Lord, O you His godly ones, And give thanks to His holy name.",
      AMPC: "Sing to the Lord, O you saints of His, and give thanks at the remembrance of His holy name.",
      TPT: "Sing to the Lord, all you godly ones! Praise his holy name."
    }
  },
  {
    reference: "Psalm 69:30",
    versions: {
      ESV: "I will praise the name of God with a song; I will magnify him with thanksgiving.",
      NIV: "I will praise God's name in song and glorify him with thanksgiving.",
      KJV: "I will praise the name of God with a song, and will magnify him with thanksgiving.",
      NKJV: "I will praise the name of God with a song, And will magnify Him with thanksgiving.",
      NLT: "Then I will praise God's name with singing, and I will honor him with thanksgiving.",
      NASB: "I will praise the name of God with song, And I will magnify Him with thanksgiving.",
      MSG: "Let me shout God's name with a praising song, Let me tell his greatness in a prayer of thanks.",
      AMP: "I will praise the name of God with a song, And I will magnify Him with thanksgiving.",
      AMPC: "I will praise the name of God with a song and will magnify Him with thanksgiving.",
      TPT: "Then my song will be a burst of praise to you. My glory-shouts will make your fame even more glorious to all who hear my praises!"
    }
  },
  {
    reference: "1 Timothy 4:4",
    versions: {
      ESV: "For everything created by God is good, and nothing is to be rejected if it is received with thanksgiving.",
      NIV: "For everything God created is good, and nothing is to be rejected if it is received with thanksgiving.",
      KJV: "For every creature of God is good, and nothing to be refused, if it be received with thanksgiving.",
      NKJV: "For every creature of God is good, and nothing is to be refused if it is received with thanksgiving.",
      NLT: "Since everything God created is good, we should not reject any of it but receive it with thanks.",
      NASB: "For everything created by God is good, and nothing is to be rejected if it is received with gratitude.",
      MSG: "Everything God created is good, and to be received with thanks. Nothing is to be sneered at and thrown out.",
      AMP: "For everything God has created is good, and nothing is to be rejected if it is received with gratitude.",
      AMPC: "For everything God has created is good, and nothing is to be thrown away or refused if it is received with thanksgiving.",
      TPT: "For everything God made is good, and we may eat it gladly if we do so with thanksgiving."
    }
  },
  {
    reference: "2 Corinthians 2:14",
    versions: {
      ESV: "But thanks be to God, who in Christ always leads us in triumphal procession, and through us spreads the fragrance of the knowledge of him everywhere.",
      NIV: "But thanks be to God, who always leads us as captives in Christ's triumphal procession and uses us to spread the aroma of the knowledge of him everywhere.",
      KJV: "Now thanks be unto God, which always causeth us to triumph in Christ, and maketh manifest the savour of his knowledge by us in every place.",
      NKJV: "Now thanks be to God who always leads us in triumph in Christ, and through us diffuses the fragrance of His knowledge in every place.",
      NLT: "But thank God! He has made us his captives and continues to lead us along in Christ's triumphal procession. Now he uses us to spread the knowledge of Christ everywhere, like a sweet perfume.",
      NASB: "But thanks be to God, who always leads us in triumph in Christ, and manifests through us the sweet aroma of the knowledge of Him in every place.",
      MSG: "In the Messiah, in Christ, God leads us from place to place in one perpetual victory parade. Through us, he brings knowledge of Christ. Everywhere we go, people breathe in the exquisite fragrance.",
      AMP: "But thanks be to God, who always leads us in triumph in Christ, and through us spreads and makes evident everywhere the sweet fragrance of the knowledge of Him.",
      AMPC: "But thanks be to God, Who in Christ always leads us in triumph [as trophies of Christ's victory] and through us spreads and makes evident the fragrance of the knowledge of God everywhere.",
      TPT: "God always makes his grace visible in Christ, who includes us as partners of his endless triumph. Through our yielded lives he spreads the fragrance of the knowledge of God everywhere we go."
    }
  }
];

// Lightweight list of additional references to rotate through
export const EXTRA_VERSE_REFERENCES = [
  "Psalm 106:1", "Psalm 118:24", "Psalm 136:1", "Isaiah 25:1", 
  "Lamentations 3:22-23", "Philippians 1:3", "Colossians 2:6-7", 
  "Colossians 4:2", "1 Chronicles 29:13", "Psalm 92:1-2", 
  "Psalm 105:1", "Psalm 145:7", "Daniel 2:23", "Ephesians 1:16", 
  "Revelation 7:12", "Psalm 119:105", "Proverbs 3:5-6", "Romans 8:28",
  "Philippians 4:13", "Jeremiah 29:11", "Isaiah 40:31", "Joshua 1:9",
  "Psalm 46:1", "Romans 12:12", "1 Corinthians 16:14", "Zephaniah 3:17",
  "Psalm 27:1", "Psalm 37:4", "Matthew 6:33", "Matthew 11:28",
  "2 Corinthians 5:7", "Galatians 5:22-23", "Ephesians 2:8-9"
];

// Legacy verses array for backward compatibility
export const GRATITUDE_VERSES: VerseOfTheDay[] = GRATITUDE_VERSES_DATA.map(v => ({
  text: v.versions.ESV || v.versions.NIV || "",
  reference: v.reference
}));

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

export function getDailyVerseReference(): string {
  const localRefs = GRATITUDE_VERSES_DATA.map(v => v.reference);
  const allRefs = [...localRefs, ...EXTRA_VERSE_REFERENCES];
  
  const today = new Date();
  const start = new Date(today.getFullYear(), 0, 0);
  const diff = today.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);
  
  return allRefs[dayOfYear % allRefs.length];
}

export async function fetchVerseText(reference: string, version: string = 'ESV'): Promise<string> {
  // 1. Check local data first (instant load)
  const localVerse = GRATITUDE_VERSES_DATA.find(v => v.reference === reference);
  if (localVerse) {
    const v = version as BibleVersion;
    if (localVerse.versions[v]) return localVerse.versions[v]!;
    if (localVerse.versions.ESV) return localVerse.versions.ESV;
  }

  // 2. Try ESV API (Requires VITE_ESV_API_KEY in .env)
  const esvApiKey = import.meta.env.VITE_ESV_API_KEY;
  if (esvApiKey && version === 'ESV') {
    try {
      const response = await fetch(
        `https://api.esv.org/v3/passage/text/?q=${encodeURIComponent(reference)}&include-headings=false&include-footnotes=false&include-verse-numbers=false&include-short-copyright=false&include-passage-references=false`,
        { headers: { 'Authorization': `Token ${esvApiKey}` } }
      );
      const data = await response.json();
      if (data.passages && data.passages.length > 0) {
        return data.passages[0].trim();
      }
    } catch (e) {
      console.warn("ESV API failed, falling back to free API", e);
    }
  }

  // 3. Fallback to bible-api.com (Free, Open Source, no key required)
  // Note: Defaults to WEB (World English Bible) if specific translation not available
  const apiVersionMap: Record<string, string> = {
    'KJV': 'kjv',
    'WEB': 'web',
    'ESV': 'web', // Fallback to WEB if ESV key missing
  };
  
  const apiVersion = apiVersionMap[version] || 'web';
  
  try {
    const response = await fetch(`https://bible-api.com/${encodeURIComponent(reference)}?translation=${apiVersion}`);
    const data = await response.json();
    if (data.text) return data.text.trim();
  } catch (e) {
    console.error("Bible API failed", e);
  }

  return "Verse text unavailable offline.";
}

export function getVerseOfTheDay(version: BibleVersion = "ESV"): VerseOfTheDay & { version: BibleVersion } {
  const today = new Date();
  const dayOfYear = Math.floor(
    (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / 86400000
  );
  const verseData = GRATITUDE_VERSES_DATA[dayOfYear % GRATITUDE_VERSES_DATA.length];
  
  // Get the text for the requested version, fallback to ESV if not available
  const text = verseData.versions[version] || verseData.versions.ESV || "";
  
  return {
    text,
    reference: verseData.reference,
    version
  };
}

export function getRandomEncouragement(): string {
  return ENCOURAGING_MESSAGES[Math.floor(Math.random() * ENCOURAGING_MESSAGES.length)];
}
