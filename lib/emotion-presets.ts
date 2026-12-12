export interface EmotionTagPreset {
  tag: string;
  samples: readonly string[];
}

export interface EmotionPresetCategory {
  id: string;
  label: string;
  items: readonly EmotionTagPreset[];
}

export const EMOTION_PRESET_CATEGORIES: readonly EmotionPresetCategory[] = [
  {
    id: 'anger',
    label: 'ANGER',
    items: [
      {
        tag: '[fierce battle cry]',
        samples: ['[fierce battle cry] Now! Finish this!!'],
      },
      {
        tag: '[panicked shouting, out of breath]',
        samples: ["[panicked shouting, out of breath] Move! Move! It's collapsing!"],
      },
      {
        tag: '[growling in anger, low voice]',
        samples: ['[growling in anger, low voice] I warned you this would happen.'],
      },
      {
        tag: '[speaking aggressively, intense tone]',
        samples: ["[speaking aggressively, intense tone] Don't take another step closer."],
      },
      {
        tag: '[yelling with fury]',
        samples: ["[yelling with fury] You have no idea what you've just done!"],
      },
      {
        tag: '[shouting angrily, volume up]',
        samples: ['[shouting angrily, volume up] Get out of my way, right now!!'],
      },
    ],
  },
  {
    id: 'laugher',
    label: 'LAUGHER',
    items: [
      {
        tag: '[evil villain laugh]',
        samples: ['[evil villain laugh] Mwahaha! Everything is going according to plan!'],
      },
      {
        tag: '[bitter laugh]',
        samples: ['[bitter laugh] Hahaha... after everything we did, it meant nothing.'],
      },
      {
        tag: '[giggling playfully]',
        samples: ["[giggling playfully] Hehehe, I knew you'd fall for it!"],
      },
      {
        tag: '[scoffing, arrogant smirk]',
        samples: ["[scoffing, arrogant smirk] Tch. Pathetic. You're still far too weak."],
      },
      {
        tag: '[laughing out loud]',
        samples: ["[laughing out loud] Ha ha ha! That's the best joke I've heard all day!"],
      },
      {
        tag: '[chuckling softly]',
        samples: ['[chuckling softly] Hahaeeh... you really thought that trap would work?'],
      },
    ],
  },
  {
    id: 'rythm',
    label: 'RYTHM',
    items: [
      {
        tag: '[dramatic pause, serious tone]',
        samples: ['[dramatic pause, serious tone] There is only one way out of this.'],
      },
      {
        tag: '[hesitant, stammering]',
        samples: ["[hesitant, stammering] I—I didn't mean to... well, it just happened."],
      },
      {
        tag: '[calm, steady narration]',
        samples: [
          '[calm, steady narration] Long ago, before the village was built, this valley was silent.',
        ],
      },
      {
        tag: '[speaking slowly, deliberate pauses]',
        samples: ['[speaking slowly, deliberate pauses] Listen... very... carefully... to every word.'],
      },
      {
        tag: '[rushed, anxious delivery]',
        samples: ["[rushed, anxious delivery] No, no, no, wait—don't touch that switch yet!"],
      },
      {
        tag: '[speaking quickly with urgency]',
        samples: [
          '[speaking quickly with urgency] Listen to me, we only have thirty seconds before the gate closes!',
        ],
      },
    ],
  },
  {
    id: 'whisper',
    label: 'WHISPER',
    items: [
      {
        tag: '[intimate, close to mic]',
        samples: ['[intimate, close to mic] Tell me the truth... what are you really hiding?'],
      },
      {
        tag: '[murmuring to oneself]',
        samples: ["[murmuring to oneself] Hmm... that doesn't add up at all..."],
      },
      {
        tag: '[soft, gentle voice]',
        samples: ["[soft, gentle voice] It's okay. You're safe now, take a deep breath."],
      },
      {
        tag: '[hushed, secretive tone]',
        samples: ['[hushed, secretive tone] Meet me behind the shrine at midnight.'],
      },
      {
        tag: '[whispering quietly]',
        samples: ['[whispering quietly] Keep your voice down... someone is right outside the door.'],
      },
    ],
  },
  {
    id: 'sad',
    label: 'SAD',
    items: [
      {
        tag: '[weary, defeated tone]',
        samples: ["[weary, defeated tone] Do whatever you want. I'm done fighting."],
      },
      {
        tag: '[gasping for air, out of breath]',
        samples: ['[gasping for air, out of breath] Hah... hah... I made it... just in time...'],
      },
      {
        tag: '[groaning in pain, strained]',
        samples: ['[groaning in pain, strained] Ugh... that hit harder than I expected...'],
      },
      {
        tag: '[crying, choked up]',
        samples: ["[crying, choked up] Please... don't leave me here alone..."],
      },
      {
        tag: '[sad, trembling voice]',
        samples: ["[sad, trembling voice] I'm sorry... I tried to save them, I really did."],
      },
      {
        tag: '[sighing deeply, exhausted]',
        samples: ["[sighing deeply, exhausted] Hah... I don't think I can keep going like this."],
      },
    ],
  },
  {
    id: 'reaction',
    label: 'REACTION',
    items: [
      {
        tag: '[gasping in shock]',
        samples: ['[gasping in shock] What?! How is that even possible?!'],
      },
      {
        tag: '[skeptical, sarcastic tone]',
        samples: ['[skeptical, sarcastic tone] Oh, brilliant plan. Truly a work of genius.'],
      },
      {
        tag: '[excited, enthusiastic energy]',
        samples: ['[excited, enthusiastic energy] Yes!! We actually pulled it off!'],
      },
      {
        tag: '[cold, emotionless stare]',
        samples: ['[cold, emotionless stare] You are irrelevant to me.'],
      },
      {
        tag: '[annoyed groan]',
        samples: ['[annoyed groan] Ugh, seriously? We have to do this all over again?'],
      },
      {
        tag: '[proud, confident declaration]',
        samples: ["[proud, confident declaration] Remember this name, because you won't forget it!"],
      },
    ],
  },
  {
    id: 'official-reaction',
    label: 'OFFICIAL TAGS (REACTION)',
    items: [
      {
        tag: '[laughing]',
        samples: [
          "[laughing] Ha, ha, I can't believe that actually worked!",
          'You really thought that [laughing] trap would stop me?',
        ],
      },
      {
        tag: '[laughing tone]',
        samples: [
          '[laughing tone] Well, you certainly took your sweet time getting here.',
          'That was a very [laughing tone] interesting excuse you just gave.',
        ],
      },
      {
        tag: '[chuckle]',
        samples: [
          '[chuckle] Hehe, you never change, do you?',
          'I suppose that [chuckle] plan makes sense after all.',
        ],
      },
      {
        tag: '[chuckling]',
        samples: [
          '[chuckling] Ha... yeah, I saw that coming from a mile away.',
          "That was honestly the [chuckling] funniest thing I've seen today.",
        ],
      },
      {
        tag: '[sigh]',
        samples: [
          '[sigh] Hah... I suppose we have to start all over again.',
          'We finally finished the [sigh] paperwork after six hours.',
        ],
      },
      {
        tag: '[inhale]',
        samples: [
          "[inhale] Alright, let's do this one more time.",
          'She took a deep breath [inhale] before opening the door.',
        ],
      },
      {
        tag: '[exhale]',
        samples: [
          '[exhale] Phew... that was way too close.',
          'He dropped his bag [exhale] finally reaching the top.',
        ],
      },
      {
        tag: '[panting]',
        samples: [
          "[panting] Hah... hah... wait up, I can't run any faster!",
          'I ran all the way [panting] uphill just to catch you.',
        ],
      },
      {
        tag: '[tsk]',
        samples: [
          '[tsk] Tch, you left the gate unlocked again.',
          'You made the exact same [tsk] mistake twice in a row.',
        ],
      },
      {
        tag: '[clearing throat]',
        samples: [
          "[clearing throat] Ahem, may I have everyone's attention please?",
          'Excuse me, I need to [clearing throat] read the announcement.',
        ],
      },
      {
        tag: '[moaning]',
        samples: [
          '[moaning] Ugh... my head is throbbing after that hit.',
          'He rolled over [moaning] loudly from the sore muscles.',
        ],
      },
    ],
  },
  {
    id: 'official-tone',
    label: 'OFFICIAL TAGS (TONE)',
    items: [
      {
        tag: '[whisper]',
        samples: [
          "[whisper] Don't move a muscle, someone is outside.",
          "I didn't want to go [whisper] inside that room.",
        ],
      },
      {
        tag: '[whisper in small voice]',
        samples: [
          "[whisper in small voice] Please don't tell anyone I broke it.",
          'She looked down and [whisper in small voice] apologized quietly.',
        ],
      },
      {
        tag: '[low voice]',
        samples: [
          '[low voice] Listen carefully, we only get one shot at this.',
          'Keep your head down and speak [low voice] softly.',
        ],
      },
      {
        tag: '[low volume]',
        samples: [
          '[low volume] The baby just fell asleep, keep it down.',
          'Turn the radio [low volume] down before you wake them.',
        ],
      },
      {
        tag: '[volume down]',
        samples: [
          "[volume down] Let's step into the hallway where nobody can hear.",
          'He leaned across the table [volume down] quietly.',
        ],
      },
      {
        tag: '[volume up]',
        samples: [
          '[volume up] Make sure the people in the back can hear you!',
          'You need to speak [volume up] louder when presenting.',
        ],
      },
      {
        tag: '[loud]',
        samples: [
          '[loud] Attention everyone, the train is departing now!',
          'That thunderclap was [loud] enough to shake the windows.',
        ],
      },
      {
        tag: '[shouting]',
        samples: [
          "[shouting] Get out of there right now, it's going to blow!",
          'Stop [shouting] across the street like that!',
        ],
      },
      {
        tag: '[screaming]',
        samples: [
          '[screaming] No!! Watch out behind you!!',
          'Everyone started [screaming] when the lights went out.',
        ],
      },
      {
        tag: '[pitch up]',
        samples: [
          "[pitch up] Oh really?! You're telling me we won?!",
          'Wait, you actually [pitch up] bought the whole thing?!',
        ],
      },
      {
        tag: '[echo]',
        samples: [
          '[echo] Hello... is anybody down there in the cavern?',
          'His voice bounced off the [echo] walls of the tunnel.',
        ],
      },
      {
        tag: '[emphasis]',
        samples: [
          '[emphasis] Never touch that red switch under any circumstances.',
          'I told you [emphasis] specifically not to open that box.',
        ],
      },
      {
        tag: '[interrupting]',
        samples: [
          "[interrupting] Hold on, wait a second, that's not what happened!",
          'I was trying to explain when he [interrupting] stopped me.',
        ],
      },
    ],
  },
  {
    id: 'official-pause',
    label: 'OFFICIAL TAGS (PAUSE)',
    items: [
      {
        tag: '[pause]',
        samples: [
          '[pause] ... And that is the real reason I came back.',
          'There is only one person [pause] responsible for this.',
        ],
      },
      {
        tag: '[short pause]',
        samples: [
          '[short pause] Look, I know this sounds crazy, but trust me.',
          'Think about it [short pause] before you make your choice.',
        ],
      },
    ],
  },
  {
    id: 'official-emotions',
    label: 'OFFICIAL TAGS (EMOTIONS)',
    items: [
      {
        tag: '[excited]',
        samples: [
          "[excited] Yes!! We finally did it, I can't believe it!",
          'I am so [excited] thrilled to finally show you this!',
        ],
      },
      {
        tag: '[excited tone]',
        samples: [
          '[excited tone] Guess what just arrived in the mail today!',
          'She told me the [excited tone] news right away.',
        ],
      },
      {
        tag: '[delight]',
        samples: [
          '[delight] Oh, this is wonderful, thank you so much!',
          'He smiled with pure [delight] opening the gift.',
        ],
      },
      {
        tag: '[angry]',
        samples: [
          '[angry] I told you not to cross that line again!',
          'Why are you always so [angry] stubborn about this?!',
        ],
      },
      {
        tag: '[sad]',
        samples: [
          "[sad] I'm sorry... I tried everything I could to save it.",
          'It was a truly [sad] goodbye at the station.',
        ],
      },
      {
        tag: '[surprised]',
        samples: [
          '[surprised] Wait—what are you doing here so early?!',
          'I was completely [surprised] shocked when I saw the score.',
        ],
      },
      {
        tag: '[shocked]',
        samples: [
          "[shocked] What?! There's no way that's true!",
          'Everyone stood there [shocked] frozen in disbelief.',
        ],
      },
      {
        tag: '[singing]',
        samples: [
          '[singing] Happy birthday to you, happy birthday dear friend!',
          'She walked down the street [singing] lalala to herself.',
        ],
      },
      {
        tag: '[professional broadcast tone]',
        samples: [
          "[professional broadcast tone] Good evening, and welcome to tonight's top headlines.",
          'He switched into his [professional broadcast tone] anchor voice on air.',
        ],
      },
      {
        tag: '[with strong accent]',
        samples: [
          '[with strong accent] Welcome to our village, traveler, come warm yourself.',
          'He greeted us [with strong accent] warmly at the door.',
        ],
      },
    ],
  },
];

export interface VoiceAdjustPreset {
  id: 'default' | 'enhance-personality' | 'tame-loudness';
  label: string;
  temperature: number;
  topP: number;
  repetitionPenalty: number;
}

export const VOICE_ADJUST_PRESETS: readonly VoiceAdjustPreset[] = [
  {
    id: 'default',
    label: 'Default',
    temperature: 0.85,
    topP: 0.8,
    repetitionPenalty: 1.0,
  },
  {
    id: 'enhance-personality',
    label: 'Enhance Personality',
    temperature: 1.3,
    topP: 0.8,
    repetitionPenalty: 1.4,
  },
  {
    id: 'tame-loudness',
    label: 'Tame Loudness',
    temperature: 0.6,
    topP: 0.8,
    repetitionPenalty: 1.0,
  },
];

export function matchVoiceAdjustPreset(
  temperature: number,
  topP: number,
  repetitionPenalty: number
): VoiceAdjustPreset['id'] | 'custom' {
  const eq = (a: number, b: number) => Math.abs(a - b) < 0.005;
  const found = VOICE_ADJUST_PRESETS.find(
    (p) =>
      eq(p.temperature, temperature) &&
      eq(p.topP, topP) &&
      eq(p.repetitionPenalty, repetitionPenalty)
  );
  return found ? found.id : 'custom';
}

export function classifyUploadedVoiceFiles(files: readonly { name: string; type: string }[]): {
  audioIndex: number;
  textIndex: number;
} {
  let audioIndex = -1;
  let textIndex = -1;

  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const lower = f.name.toLowerCase();
    if (lower.endsWith('.txt') || f.type === 'text/plain') {
      if (textIndex === -1) textIndex = i;
    } else if (
      /\.(wav|mp3|ogg|flac|m4a|aac|opus)$/i.test(lower) ||
      f.type.startsWith('audio/')
    ) {
      if (audioIndex === -1) audioIndex = i;
    }
  }

  return { audioIndex, textIndex };
}
