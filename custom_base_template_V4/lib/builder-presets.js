const presetGlassCard = {
  background: '#000000', opacity: 45, nameColor: '#eeeeee', messageColor: '#ffffff',
  borderColor: '#ffffff', borderWidth: 1, borderOpacity: 15
};
const presetGlassStack = {
  placement: { x: 58, y: 32, width: 900, height: 1015, scale: 1 },
  stack: { direction: 'up', limit: 8, gap: 4 },
  cardStyle: presetGlassCard,
  categoryColors: true,
  categoryPalette: { support: { background: '#594919', border: '#ffd700' } },
  giftColor: { enabled: true, background: 90, border: 100 }
};

window.VCT_BUILDER_PRESETS = [
  {
    id: 'sakura', name: '桜の台紙', description: '桜色のグラデーションと四隅の飾り。右側に上積みで表示。',
    settings: {
      memberCommentColor: false,
      placement: { x: 1300, y: 106, width: 520, height: 800, scale: 1 },
      stack: { direction: 'up' },
      areaStyle: {
        background: '#fff0f6', opacity: 92, gradient: 'linear', gradientColor: '#f4aacd', gradientAngle: 145,
        borderColor: '#fff7fa', borderWidth: 2, borderOpacity: 95, radius: 28,
        paddingX: 48, paddingY: 56, topLeft: '🌸', bottomRight: '🌸',
        decorationSize: 32, decorationOpacity: 90, decorationInset: 10
      },
      cardStyle: {
        background: '#fff8fc', opacity: 75, borderColor: '#db7daa', borderWidth: 1, borderOpacity: 55,
        radius: 12, nameColor: '#76284c', messageColor: '#49223a'
      },
      rain: { enabled: true, emoji: '🌸', count: 12, motion: 'float' }
    }
  },
  {
    id: 'neon', name: 'ネオンの台紙', description: '青紫の台紙をシアンで縁取り、支援カードをマゼンタの光が巡ります。',
    settings: {
      placement: { x: 96, y: 108, width: 512, height: 850, scale: 1 },
      stack: { direction: 'up', limit: 6, gap: 10 },
      areaStyle: {
        background: '#071327', opacity: 96, gradient: 'linear', gradientColor: '#211039', gradientAngle: 150,
        borderColor: '#55e9fa', borderWidth: 2, borderOpacity: 84, radius: 18, frameGlow: 16,
        paddingX: 24, paddingY: 44, topLeft: '✦', bottomRight: '✦',
        decorationSize: 20, decorationOpacity: 75, decorationInset: 12
      },
      cardStyle: {
        background: '#112042', opacity: 96, gradient: 'linear', gradientColor: '#241835', gradientAngle: 112,
        nameColor: '#b6eeff', messageColor: '#f0f5ff', textGlow: 3,
        textGlowSource: 'custom', textGlowColor: '#5f82ce',
        borderColor: '#66cce6', borderWidth: 1, borderOpacity: 72, radius: 8, frameGlow: 4
      },
      categoryColors: true,
      categoryPalette: {
        membership: { background: '#362255', border: '#c9a2ff' },
        support: { background: '#4a1c43', border: '#ff87dc' }
      },
      cardDecoration: { kind: 'glow', target: 'support' },
      flash: { mode: 'trace', colorMode: 'comment', duration: 3, strength: 65 }
    }
  },
  {
    id: 'tanzaku', name: '短冊コメント', description: '淡い紙色の短冊に、本文を右から左へ縦書きで表示します。',
    settings: {
      layout: 'popup',
      popup: { writing: 'vertical', verticalHeight: 300, width: 180, seconds: 9 },
      font: { kind: 'serif' },
      cardStyle: { background: '#fff5dd', opacity: 97, nameColor: '#704638', messageColor: '#30231e',
        borderColor: '#ba815f', borderWidth: 1, radius: 5 }
    }
  },
  {
    id: 'tanzaku-fall', name: '降る短冊コメント', description: '縦書きの短冊が画面外の上から真下に降ります。',
    settings: {
      layout: 'motion',
      motion: { fall: 'straight', writing: 'vertical', verticalHeight: 300 },
      font: { kind: 'serif' },
      cardStyle: { background: '#fff5dd', opacity: 97, nameColor: '#704638', messageColor: '#30231e',
        borderColor: '#ba815f', borderWidth: 1, radius: 5 }
    }
  },
  {
    id: 'underbar', name: 'Underbar グラス', description: 'view_comment_Underbar_V2.1風。半透明の黒いカードが画面下を右から左へ流れます。',
    settings: {
      layout: 'underbar',
      underbar: { textMode: 'ellipsis', direction: 'rtl', lanes: 4, bottom: 28, width: 760 },
      cardStyle: presetGlassCard,
      giftColor: { enabled: true, background: 35, border: 70 }
    }
  },
  {
    id: 'flash', name: 'Flash 光の帯', description: '支援とメンバーイベントのカードを、光の帯が横切ります。',
    settings: {
      ...presetGlassStack,
      cardDecoration: { kind: 'glow', target: 'support-membership' },
      flash: { mode: 'shimmer', colorMode: 'comment' }
    }
  },
  {
    id: 'stars', name: 'Stars 星降り', description: '支援とメンバーイベントのカードに星がきらめく、半透明の上積み。',
    settings: {
      ...presetGlassStack,
      cardDecoration: { kind: 'stars', target: 'support-membership' }
    }
  },
  {
    id: 'heart', name: 'Heart ハート', description: '支援とメンバーイベントのカードに、ハートが浮かびます。',
    settings: {
      ...presetGlassStack,
      cardDecoration: { kind: 'heart', target: 'support-membership' }
    }
  }
];
