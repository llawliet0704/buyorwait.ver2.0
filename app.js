'use strict';

const form = document.getElementById('decisionForm');
const screens = Array.from(document.querySelectorAll('.step-screen'));
const progressItems = Array.from(document.querySelectorAll('.progress-item'));
const sampleButton = document.getElementById('sampleButton');
const restartButton = document.getElementById('restartButton');
const questionBackButton = document.getElementById('questionBackButton');
const questionNextButton = document.getElementById('questionNextButton');
const questionTitle = document.getElementById('questionTitle');
const questionHelp = document.getElementById('questionHelp');
const questionContext = document.getElementById('questionContext');
const questionCounter = document.getElementById('questionCounter');
const questionInput = document.getElementById('questionInput');
const questionError = document.getElementById('questionError');
const priceLabel = document.getElementById('priceLabel');
const priceUnit = document.getElementById('priceUnit');
const priceHint = document.getElementById('priceHint');

const state = {
  step: 1,
  questionIndex: 0,
  itemName: '',
  category: '',
  price: 0,
  hesitation: '',
  answers: {},
  questions: []
};

const categoryLabels = {
  object: 'モノ',
  food: '食品・外食',
  experience: '旅行・体験',
  subscription: 'サブスク・サービス'
};

const hesitationLabels = {
  price: '値段が高い',
  use: '本当に使うか不安',
  need: '必要なのか分からない',
  compare: '他の候補と迷う',
  timing: '今買うべきか迷う',
  vague: 'なんとなく決めきれない'
};

const commonQuestions = [
  {
    id: 'budget',
    context: '家計安全性',
    title: 'この金額を払った後、家計はどうなりますか？',
    help: '収入や貯金額そのものではなく、購入後の負担感で答えてください。',
    type: 'choice',
    options: [
      { label: 'ほぼ影響しない', value: 'safe', score: 100 },
      { label: '他の出費を少し調整すれば払える', value: 'adjust', score: 72 },
      { label: '今月の予算を超える', value: 'over', score: 35 },
      { label: '生活費・支払い・貯金目標に影響する', value: 'harm', score: 0 }
    ]
  },
  {
    id: 'wantedDays',
    context: '衝動リスク',
    title: '欲しいと思ってから、どれくらい経っていますか？',
    help: '長く欲しいものほど正しい、という意味ではありません。勢いによる判断かを確認します。',
    type: 'choice',
    options: [
      { label: '今日・数時間以内', value: 'today', score: 20 },
      { label: '2〜6日', value: 'fewDays', score: 45 },
      { label: '1〜4週間', value: 'weeks', score: 72 },
      { label: '1か月以上', value: 'month', score: 92 }
    ]
  }
];

const categoryQuestions = {
  object: [
    {
      id: 'usageFrequency',
      context: '利用の現実性',
      title: '購入後、どれくらいの頻度で使いそうですか？',
      help: '理想ではなく、今の生活に組み込んだ場合の現実的な頻度で答えてください。',
      type: 'choice',
      options: [
        { label: 'ほぼ毎日', value: 'daily', score: 100, usesPerYear: 365 },
        { label: '週に2〜4回', value: 'weeklySeveral', score: 82, usesPerYear: 156 },
        { label: '月に1〜4回', value: 'monthly', score: 55, usesPerYear: 24 },
        { label: '使う場面がまだ曖昧', value: 'unclear', score: 20, usesPerYear: 0 }
      ]
    },
    {
      id: 'overlap',
      context: '代替可能性',
      title: '同じ目的を満たすものを、すでに持っていますか？',
      help: '持っている場合は、新しく買うものとの違いを説明できるかが重要です。',
      type: 'choice',
      options: [
        { label: '持っていない', value: 'none', score: 100 },
        { label: 'あるが、違いと買い替える理由は明確', value: 'clearDifference', score: 78 },
        { label: 'ある。違いは少し曖昧', value: 'someOverlap', score: 42 },
        { label: 'ほぼ同じものを持っている', value: 'duplicate', score: 10 }
      ]
    }
  ],
  food: [
    {
      id: 'usualCost',
      context: '追加負担',
      title: '買わない場合、普段はいくらくらい使いますか？',
      help: '今回の金額との差額が、味・便利さ・体験に追加で払う金額です。',
      type: 'number',
      min: 0,
      unit: '円',
      placeholder: '例：800'
    },
    {
      id: 'specialness',
      context: '体験価値',
      title: '今回ならではの価値はどれくらいありますか？',
      help: '味、店、相手、祝い事、季節限定などを含めて考えてください。',
      type: 'choice',
      options: [
        { label: 'かなり特別で、代替しにくい', value: 'high', score: 100 },
        { label: '普段より明確に楽しみ', value: 'mediumHigh', score: 78 },
        { label: '少し楽しみだが、代替はできる', value: 'medium', score: 52 },
        { label: '勢い・空腹・広告の影響が大きい', value: 'low', score: 18 }
      ]
    }
  ],
  experience: [
    {
      id: 'experienceDays',
      context: '価格の見え方',
      title: 'この旅行・体験は何日分ですか？',
      help: '日帰りや数時間のイベントは「1日」と入力してください。',
      type: 'number',
      min: 1,
      unit: '日',
      placeholder: '例：3'
    },
    {
      id: 'uniqueness',
      context: '希少性',
      title: '今回を逃すと、同じ体験はどれくらい代替しにくいですか？',
      help: '時期、場所、同行者、出演者、休暇などを含めて判断してください。',
      type: 'choice',
      options: [
        { label: '今しか成立しない', value: 'nowOnly', score: 100 },
        { label: '別の機会はあるが、今回の条件がかなり良い', value: 'rare', score: 80 },
        { label: '時期を変えてもほぼ同じ体験ができる', value: 'replaceable', score: 48 },
        { label: '近い体験をもっと安く代替できる', value: 'easyAlternative', score: 18 }
      ]
    }
  ],
  subscription: [
    {
      id: 'monthlyUses',
      context: '利用の現実性',
      title: '月に何回使う見込みですか？',
      help: '「契約したら使う」ではなく、現在の生活から見た回数で入力してください。',
      type: 'number',
      min: 0,
      unit: '回／月',
      placeholder: '例：12'
    },
    {
      id: 'substitute',
      context: '代替可能性',
      title: '無料版や、すでに契約中のサービスで代替できますか？',
      help: '機能の一部ではなく、自分が使いたい目的を満たせるかで判断してください。',
      type: 'choice',
      options: [
        { label: '代替できない', value: 'none', score: 100 },
        { label: '代替はあるが、今回の方が明確に良い', value: 'better', score: 76 },
        { label: '無料版・既存契約でほぼ足りる', value: 'mostlyEnough', score: 36 },
        { label: 'すでに似た契約をしている', value: 'duplicate', score: 10 }
      ]
    }
  ]
};

const hesitationQuestions = {
  price: [
    {
      id: 'priceAcceptance',
      context: '価格への納得',
      title: 'セールやポイントがなくても、この価格で欲しいですか？',
      help: '割引ではなく、商品・体験そのものに払いたいかを確認します。',
      type: 'choice',
      options: [
        { label: 'この価格でも欲しい', value: 'yes', score: 100 },
        { label: '少し迷うが、価格は許容できる', value: 'mostly', score: 72 },
        { label: '安くならないと買いたくない', value: 'discountOnly', score: 35 },
        { label: '価格を見ると後悔しそう', value: 'regret', score: 10 }
      ]
    },
    {
      id: 'priorityTradeoff',
      context: '機会費用',
      title: 'この金額を使うことで、諦めるものはありますか？',
      help: '別の買い物、旅行、貯金、日々の余裕などを思い浮かべてください。',
      type: 'choice',
      options: [
        { label: '特にない', value: 'none', score: 100 },
        { label: '小さな出費を少し控える程度', value: 'small', score: 75 },
        { label: '他に欲しいものを1つ諦める', value: 'medium', score: 45 },
        { label: '大切な予定・貯金目標を崩す', value: 'large', score: 5 }
      ]
    }
  ],
  use: [
    {
      id: 'useScenes',
      context: '使用の具体性',
      title: '実際に使う場面を、いくつ具体的に挙げられますか？',
      help: '曜日、場所、行動まで想像できる場面を数えてください。',
      type: 'choice',
      options: [
        { label: '3つ以上、具体的に挙げられる', value: 'threePlus', score: 100 },
        { label: '1〜2つは具体的に挙げられる', value: 'oneTwo', score: 70 },
        { label: 'なんとなく使いそう', value: 'vague', score: 35 },
        { label: 'まだ使う場面が浮かばない', value: 'none', score: 5 }
      ]
    },
    {
      id: 'pastBehavior',
      context: '過去の行動',
      title: '似た目的のものを、過去に使い続けられましたか？',
      help: '理想の自分ではなく、実際の継続実績を参考にします。',
      type: 'choice',
      options: [
        { label: '同種のものを継続して使っている', value: 'continued', score: 100 },
        { label: '似た習慣は続いている', value: 'similar', score: 78 },
        { label: '続いたことも、放置したこともある', value: 'mixed', score: 48 },
        { label: '過去にも買って放置した', value: 'abandoned', score: 10 }
      ]
    }
  ],
  need: [
    {
      id: 'valueType',
      context: '得たい価値',
      title: 'この買い物で、いちばん得たいものは何ですか？',
      help: '「必要か」ではなく、何にお金を交換するのかを明確にします。',
      type: 'choice',
      options: [
        { label: '問題解決・健康・安全', value: 'problem', score: 95 },
        { label: '楽しさ・体験・人との時間', value: 'joy', score: 88 },
        { label: '上達・創作・自己表現', value: 'growth', score: 90 },
        { label: '所有欲・見栄・なんとなく', value: 'ownership', score: 35 }
      ]
    },
    {
      id: 'specificChange',
      context: '生活への変化',
      title: '買った後、生活の何が変わるか説明できますか？',
      help: '小さな変化でも構いません。変化が具体的なら、必需品でなくても価値はあります。',
      type: 'choice',
      options: [
        { label: '具体的な変化を説明できる', value: 'clear', score: 100 },
        { label: 'おおよそ説明できる', value: 'somewhat', score: 70 },
        { label: '気分が上がりそう、程度', value: 'feeling', score: 45 },
        { label: '何が変わるか分からない', value: 'none', score: 10 }
      ]
    }
  ],
  compare: [
    {
      id: 'topPriority',
      context: '比較軸',
      title: '候補を比べるうえで、最優先の条件は決まっていますか？',
      help: '価格、性能、見た目、軽さ、場所、日程など、最重要の1つを決められるか確認します。',
      type: 'choice',
      options: [
        { label: '1つに決まっている', value: 'clear', score: 100 },
        { label: '2つまで絞れている', value: 'two', score: 72 },
        { label: '条件が多く、優先順位が曖昧', value: 'many', score: 35 },
        { label: '何を比べればよいか分からない', value: 'none', score: 10 }
      ]
    },
    {
      id: 'candidateWinner',
      context: '候補の差',
      title: '最優先条件では、今回の候補が明確に勝っていますか？',
      help: '総合点ではなく、自分が最も重視する点で判断してください。',
      type: 'choice',
      options: [
        { label: '明確に勝っている', value: 'wins', score: 100 },
        { label: '少し勝っている', value: 'slight', score: 70 },
        { label: 'ほぼ互角', value: 'tie', score: 42 },
        { label: '別の候補の方が勝っている', value: 'loses', score: 5 }
      ]
    }
  ],
  timing: [
    {
      id: 'needDate',
      context: '必要時期',
      title: 'いつまでに必要ですか？',
      help: '「欲しい日」ではなく、使う予定から逆算してください。',
      type: 'choice',
      options: [
        { label: '1週間以内に具体的な予定がある', value: 'soon', score: 100 },
        { label: '1か月以内に使う予定がある', value: 'month', score: 78 },
        { label: 'いつか使うが、時期は未定', value: 'someday', score: 38 },
        { label: '今すぐ必要な理由はない', value: 'none', score: 12 }
      ]
    },
    {
      id: 'waitCost',
      context: '待つデメリット',
      title: '1か月待つと、具体的な損失や不便がありますか？',
      help: '売り切れへの不安ではなく、使えないことで失う価値を考えてください。',
      type: 'choice',
      options: [
        { label: '予定や機会を逃す', value: 'large', score: 100 },
        { label: '不便が続く', value: 'medium', score: 72 },
        { label: '少し気になる程度', value: 'small', score: 40 },
        { label: '特にない', value: 'none', score: 10 }
      ]
    }
  ],
  vague: [
    {
      id: 'strongestAttraction',
      context: '欲しい理由',
      title: 'いちばん強く惹かれているのはどこですか？',
      help: '正解はありません。自分の欲しさの正体に近いものを選んでください。',
      type: 'choice',
      options: [
        { label: '具体的な問題が解決する', value: 'problem', score: 95 },
        { label: '使う・体験することが楽しみ', value: 'enjoy', score: 85 },
        { label: '見た目・ブランド・所有感', value: 'ownership', score: 52 },
        { label: 'セール・話題・周囲の影響', value: 'external', score: 22 }
      ]
    },
    {
      id: 'biggestConcern',
      context: '最大の不安',
      title: 'いちばん大きな不安は何ですか？',
      help: '結果では、この不安を解消する条件を出します。',
      type: 'choice',
      options: [
        { label: 'お金を使った後の後悔', value: 'money', score: 45 },
        { label: '使わなくなること', value: 'unused', score: 45 },
        { label: 'もっと良い候補があること', value: 'betterOption', score: 50 },
        { label: '買わずに機会を逃すこと', value: 'miss', score: 75 }
      ]
    }
  ]
};

function selectedValue(name) {
  const selected = form.querySelector(`input[name="${name}"]:checked`);
  return selected ? selected.value : '';
}

function updatePriceCopy() {
  const category = selectedValue('category');
  if (category === 'subscription') {
    priceLabel.textContent = '月額料金';
    priceUnit.textContent = '円／月';
    priceHint.textContent = '初月割引ではなく、通常時に毎月払う金額を入力してください。';
  } else if (category === 'experience') {
    priceLabel.textContent = '旅行・体験の総額';
    priceUnit.textContent = '円';
    priceHint.textContent = '交通、宿泊、チケットなどを含めた、おおよその総額を入力してください。';
  } else if (category === 'food') {
    priceLabel.textContent = '今回支払う金額';
    priceUnit.textContent = '円';
    priceHint.textContent = '1人分として判断したい場合は、自分が負担する金額を入力してください。';
  } else {
    priceLabel.textContent = '支払う総額';
    priceUnit.textContent = '円';
    priceHint.textContent = '送料や手数料を含めた、おおよその総額を入力してください。';
  }
}

function setStep(step) {
  state.step = step;
  screens.forEach((screen) => {
    const isCurrent = Number(screen.dataset.step) === step;
    screen.hidden = !isCurrent;
    screen.classList.toggle('active', isCurrent);
  });
  progressItems.forEach((item) => {
    const itemStep = Number(item.dataset.progress);
    item.classList.toggle('active', itemStep === step);
    item.classList.toggle('complete', itemStep < step);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function validateStep1() {
  const name = document.getElementById('itemName').value.trim();
  const category = selectedValue('category');
  const price = Number(document.getElementById('price').value);
  const error = document.getElementById('step1Error');
  error.textContent = '';

  if (!name) {
    error.textContent = '商品・体験名を入力してください。';
    return false;
  }
  if (!category) {
    error.textContent = '買い物の種類を選んでください。';
    return false;
  }
  if (!Number.isFinite(price) || price <= 0) {
    error.textContent = '0円より大きい金額を入力してください。';
    return false;
  }

  state.itemName = name;
  state.category = category;
  state.price = price;
  return true;
}

function validateStep2() {
  const hesitation = selectedValue('hesitation');
  const error = document.getElementById('step2Error');
  error.textContent = '';
  if (!hesitation) {
    error.textContent = 'いちばん近い迷いを1つ選んでください。';
    return false;
  }
  state.hesitation = hesitation;
  return true;
}

function buildQuestions() {
  state.questions = [
    ...commonQuestions,
    ...categoryQuestions[state.category],
    ...hesitationQuestions[state.hesitation]
  ];
  state.questionIndex = 0;
  state.answers = {};
}

function renderQuestion() {
  const question = state.questions[state.questionIndex];
  const current = state.questionIndex + 1;
  questionCounter.textContent = `${current} / ${state.questions.length}`;
  questionContext.textContent = `${categoryLabels[state.category]}・${question.context}`;
  questionTitle.textContent = question.title;
  questionHelp.textContent = question.help;
  questionError.textContent = '';
  questionInput.replaceChildren();

  if (question.type === 'choice') {
    const wrapper = document.createElement('div');
    wrapper.className = 'answer-options';
    question.options.forEach((option, index) => {
      const label = document.createElement('label');
      label.className = 'answer-option';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = `question-${question.id}`;
      input.value = option.value;
      input.dataset.optionIndex = String(index);
      if (state.answers[question.id]?.value === option.value) input.checked = true;
      const text = document.createElement('span');
      text.textContent = option.label;
      label.append(input, text);
      wrapper.appendChild(label);
    });
    questionInput.appendChild(wrapper);
  } else {
    const wrapper = document.createElement('div');
    wrapper.className = 'number-answer';
    const inputWrap = document.createElement('div');
    inputWrap.className = 'input-with-unit';
    const input = document.createElement('input');
    input.type = 'number';
    input.id = `question-${question.id}`;
    input.min = String(question.min ?? 0);
    input.step = '1';
    input.inputMode = 'numeric';
    input.placeholder = question.placeholder || '';
    input.value = state.answers[question.id]?.value ?? '';
    const unit = document.createElement('span');
    unit.textContent = question.unit;
    inputWrap.append(input, unit);
    wrapper.appendChild(inputWrap);
    questionInput.appendChild(wrapper);
    input.focus();
  }

  questionBackButton.textContent = state.questionIndex === 0 ? '迷いの選択に戻る' : '1つ戻る';
  questionNextButton.textContent = state.questionIndex === state.questions.length - 1 ? '判断結果を見る' : '次へ';
}

function saveCurrentAnswer() {
  const question = state.questions[state.questionIndex];
  questionError.textContent = '';

  if (question.type === 'choice') {
    const selected = questionInput.querySelector('input:checked');
    if (!selected) {
      questionError.textContent = 'もっとも近いものを1つ選んでください。';
      return false;
    }
    const option = question.options[Number(selected.dataset.optionIndex)];
    state.answers[question.id] = {
      value: option.value,
      label: option.label,
      score: option.score,
      usesPerYear: option.usesPerYear
    };
  } else {
    const input = questionInput.querySelector('input[type="number"]');
    const value = Number(input.value);
    if (!Number.isFinite(value) || value < (question.min ?? 0)) {
      questionError.textContent = `${question.min ?? 0}${question.unit}以上で入力してください。`;
      return false;
    }
    state.answers[question.id] = {
      value,
      label: `${value.toLocaleString('ja-JP')}${question.unit}`
    };
  }
  return true;
}

function answerScore(id, fallback = 50) {
  const value = state.answers[id]?.score;
  return Number.isFinite(value) ? value : fallback;
}

function average(values) {
  const valid = values.filter(Number.isFinite);
  if (valid.length === 0) return 50;
  return valid.reduce((sum, value) => sum + value, 0) / valid.length;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function yen(value, digits = 0) {
  return `${new Intl.NumberFormat('ja-JP', {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits
  }).format(Number.isFinite(value) ? value : 0)}円`;
}

function getDimensionScores() {
  const budget = answerScore('budget');
  const impulse = answerScore('wantedDays');

  const categoryUse = {
    object: answerScore('usageFrequency'),
    food: answerScore('specialness'),
    experience: answerScore('uniqueness'),
    subscription: (() => {
      const uses = Number(state.answers.monthlyUses?.value || 0);
      if (uses >= 12) return 95;
      if (uses >= 6) return 78;
      if (uses >= 2) return 52;
      return 18;
    })()
  }[state.category];

  const categoryValue = {
    object: answerScore('overlap'),
    food: answerScore('specialness'),
    experience: answerScore('uniqueness'),
    subscription: answerScore('substitute')
  }[state.category];

  const hesitationScores = {
    price: [answerScore('priceAcceptance'), answerScore('priorityTradeoff')],
    use: [answerScore('useScenes'), answerScore('pastBehavior')],
    need: [answerScore('valueType'), answerScore('specificChange')],
    compare: [answerScore('topPriority'), answerScore('candidateWinner')],
    timing: [answerScore('needDate'), answerScore('waitCost')],
    vague: [answerScore('strongestAttraction'), answerScore('biggestConcern')]
  }[state.hesitation];

  const value = clamp(average([categoryValue, hesitationScores[0], hesitationScores[1]]), 0, 100);
  const feasibility = clamp(average([categoryUse, ...hesitationScores]), 0, 100);
  const calmness = clamp(average([impulse, state.hesitation === 'timing' ? answerScore('waitCost') : 65]), 0, 100);

  return { budget, value, feasibility, calmness };
}

function categoryCostView() {
  const price = state.price;

  if (state.category === 'object') {
    const usesPerYear = state.answers.usageFrequency?.usesPerYear || 0;
    if (usesPerYear > 0) {
      const perUse = price / usesPerYear;
      return {
        headline: `1年使うと、1回あたり約${yen(perUse, perUse < 100 ? 1 : 0)}`,
        description: `初年度に${usesPerYear.toLocaleString('ja-JP')}回使う想定で換算しています。長く使えば1回あたりはさらに下がります。`
      };
    }
    return {
      headline: `${yen(price)}を払う買い物`,
      description: '使用頻度が曖昧なため、1回あたりの金額はまだ出せません。価格より先に、使う場面を具体化する必要があります。'
    };
  }

  if (state.category === 'food') {
    const usual = Number(state.answers.usualCost?.value || 0);
    const extra = Math.max(price - usual, 0);
    return {
      headline: `普段との差額は${yen(extra)}`,
      description: `今回の${yen(price)}すべてではなく、普段の${yen(usual)}との差額を味・便利さ・特別な体験に払う判断です。`
    };
  }

  if (state.category === 'experience') {
    const days = Math.max(Number(state.answers.experienceDays?.value || 1), 1);
    return {
      headline: `1日あたり約${yen(price / days)}`,
      description: `${days}日分の旅行・体験として換算しています。安さではなく、今回しか得にくい経験かと合わせて見ます。`
    };
  }

  const monthlyUses = Number(state.answers.monthlyUses?.value || 0);
  const annual = price * 12;
  return {
    headline: monthlyUses > 0
      ? `1回あたり約${yen(price / monthlyUses, price / monthlyUses < 100 ? 1 : 0)}`
      : `年間では${yen(annual)}`,
    description: monthlyUses > 0
      ? `月${monthlyUses.toLocaleString('ja-JP')}回使う想定です。年間では${yen(annual)}を支払います。`
      : `月額${yen(price)}、年間では${yen(annual)}です。利用回数が0のため、1回あたりは算出できません。`
  };
}

function strongestWeakness(dimensions) {
  const entries = [
    ['budget', dimensions.budget],
    ['value', dimensions.value],
    ['feasibility', dimensions.feasibility],
    ['calmness', dimensions.calmness]
  ];
  return entries.sort((a, b) => a[1] - b[1])[0][0];
}

function makeDecision() {
  const d = getDimensionScores();
  const total = d.budget * 0.34 + d.value * 0.27 + d.feasibility * 0.24 + d.calmness * 0.15;
  const weakness = strongestWeakness(d);
  const budgetAnswer = state.answers.budget?.value;
  const impulseAnswer = state.answers.wantedDays?.value;
  const hasHardBudgetStop = budgetAnswer === 'harm';
  const budgetOver = budgetAnswer === 'over';
  const impulseHigh = impulseAnswer === 'today' || impulseAnswer === 'fewDays';

  let type = 'conditional';
  let verdict = '条件付きで買ってよい';
  let tag = 'CONDITIONAL';
  let summary = '商品・体験そのものには価値がありますが、1つだけ確認してから決めると後悔しにくくなります。';

  if (hasHardBudgetStop) {
    type = 'bad';
    verdict = '今は見送る';
    tag = 'NOT NOW';
    summary = '価値がないのではなく、今買うと生活費・支払い・貯金目標を傷つけるため、タイミングが合っていません。';
  } else if (budgetOver) {
    type = 'bad';
    verdict = '今月は見送る';
    tag = 'WAIT FOR BUDGET';
    summary = '欲しい理由はあっても、今月の予算を超えています。予算を確保してから再判定する方が安全です。';
  } else if (impulseHigh && d.calmness < 50) {
    type = 'conditional';
    verdict = impulseAnswer === 'today' ? '72時間待つ' : 'いったん保留';
    tag = 'COOL DOWN';
    summary = '判断材料より、タイミングの勢いが強い状態です。欲しさが残るかを確認してから決めるのが妥当です。';
  } else if (d.feasibility < 42 && d.value >= 55) {
    type = 'try';
    verdict = 'まず試す';
    tag = 'TRY FIRST';
    summary = '価値は感じていますが、実際に使う・続ける確度がまだ低いため、購入前に小さく試すのが合理的です。';
  } else if (state.hesitation === 'compare' && answerScore('candidateWinner') < 55) {
    type = 'conditional';
    verdict = '比較を続ける';
    tag = 'COMPARE';
    summary = '今回の候補が最優先条件で勝っていません。候補を増やすのではなく、比較軸を1つに絞る必要があります。';
  } else if (total >= 76 && d.value >= 68 && d.feasibility >= 62) {
    type = 'good';
    verdict = '買ってよい';
    tag = 'BUY';
    summary = '家計への負担が許容範囲で、得たい価値と利用・体験の見込みも具体的です。現時点では購入を止める強い理由がありません。';
  } else if (total < 48 || (d.value < 38 && d.feasibility < 50)) {
    type = 'bad';
    verdict = '今回は見送る';
    tag = 'PASS';
    summary = '価格に対して得たい価値か、実際に使う見込みのどちらかが弱く、今買う根拠が不足しています。';
  }

  return { ...d, total, weakness, type, verdict, tag, summary };
}

function diagnose(decision) {
  const weakestScore = Math.min(decision.budget, decision.value, decision.feasibility, decision.calmness);

  if (weakestScore >= 65) {
    const balancedDiagnosis = {
      price: {
        title: '買えないのではなく、価格への最後の納得が欲しい状態です',
        text: '家計・価値・利用見込みに大きな弱点はありません。最終的には、この金額を他の使い道より優先してもよいかを確認すれば決められます。'
      },
      use: {
        title: '使う見込みはあり、最後に継続条件を確認したい状態です',
        text: '大きな利用リスクは見えていません。いつ・どこで使うかを1つ予定に落とし込めれば、購入後の放置をさらに防げます。'
      },
      need: {
        title: '必需品ではなくても、得たい価値は成立しています',
        text: 'なくても生活できることと、買う価値がないことは別です。楽しさ・経験・上達などに、この金額を払う納得があるかが最後の確認点です。'
      },
      compare: {
        title: '候補の差は見えており、最優先条件で決められる状態です',
        text: 'すべての項目で完璧な候補を探す必要はありません。自分が最も重視する条件で勝つものを選べば、十分に合理的です。'
      },
      timing: {
        title: '買う根拠はあり、今である理由を最後に確認したい状態です',
        text: '購入自体には大きな問題がありません。1か月待つデメリットが本当にあるなら今、なければ急がず待つ、という判断ができます。'
      },
      vague: {
        title: '大きな問題はなく、最後の不安を言葉にしたい状態です',
        text: '家計・価値・実現性に致命的な弱点はありません。結果に出た条件を1つ確認できれば、購入か見送りかを決められます。'
      }
    };
    return balancedDiagnosis[state.hesitation];
  }

  const diagnosisMap = {
    budget: {
      title: '商品ではなく、支払うタイミングに迷っています',
      text: '欲しい理由の弱さよりも、購入後の家計負担が判断を止めています。価格を正当化するより、無理なく払える時期を決める方が先です。'
    },
    value: {
      title: '欲しい気持ちはあるが、何に払うかが曖昧です',
      text: '便利さ、楽しさ、経験、上達など、得たい価値がまだ価格と結びついていません。買った後に何が変わるかを一文で言えるかが分岐点です。'
    },
    feasibility: {
      title: '価値よりも、実際に使うかが不安です',
      text: '商品の魅力はありますが、生活に組み込む場面や継続実績が弱い状態です。試用やレンタルが最も有効です。'
    },
    calmness: {
      title: '商品の問題より、判断を急いでいます',
      text: 'セール、話題性、欲しくなった直後の勢いが含まれています。時間を置いても欲しさが残るか確認すると、判断の精度が上がります。'
    }
  };

  if (state.hesitation === 'compare' && answerScore('candidateWinner') < 55) {
    return {
      title: '候補が多いのではなく、比較軸が定まっていません',
      text: '機能をすべて比較すると決まりません。自分が最優先する条件を1つ決め、その条件で勝つ候補を選ぶ必要があります。'
    };
  }

  return diagnosisMap[decision.weakness];
}

function buildReasons(decision) {
  const reasons = [];
  const budget = state.answers.budget?.value;
  if (budget === 'safe') reasons.push('購入後も家計への影響が小さく、支払い自体は無理のない範囲です。');
  if (budget === 'adjust') reasons.push('支払いは可能ですが、他の出費を少し調整する必要があります。');
  if (budget === 'over') reasons.push('今月の予算を超えるため、商品価値とは別にタイミングの問題があります。');
  if (budget === 'harm') reasons.push('生活費・支払い・貯金目標に影響するため、現時点では購入条件を満たしません。');

  if (decision.value >= 72) reasons.push('得たい価値が比較的明確で、単なる所有欲だけの買い物ではありません。');
  else if (decision.value < 45) reasons.push('価格と引き換えに得たい価値が、まだ十分に言語化できていません。');
  else reasons.push('一定の魅力はありますが、価格に見合う理由はもう一段具体化できます。');

  if (decision.feasibility >= 72) reasons.push('実際の利用場面・体験条件が具体的で、買った後に活用できる見込みがあります。');
  else if (decision.feasibility < 45) reasons.push('利用場面や継続見込みが弱く、購入後に放置するリスクがあります。');
  else reasons.push('使う可能性はありますが、頻度や具体的な場面に不確実さが残ります。');

  if (decision.calmness < 50) reasons.push('欲しくなってから日が浅く、判断の勢いが結果に影響している可能性があります。');
  else reasons.push('一定期間検討しており、衝動だけで決めている可能性は低めです。');

  return reasons.slice(0, 4);
}

function buildConditions(decision) {
  const conditions = [];
  const budget = state.answers.budget?.value;

  if (budget === 'harm' || budget === 'over') conditions.push('生活費や貯金目標を崩さず、購入専用の予算を確保できること。');
  if (decision.feasibility < 65) conditions.push('使う場面を3つ具体的に挙げるか、試用・レンタルで継続できることを確認すること。');
  if (decision.value < 65) conditions.push('「買うと生活の何が変わるか」を一文で説明できること。');
  if (decision.calmness < 60) conditions.push('72時間以上置き、セール終了後でも欲しいか再確認すること。');

  if (state.category === 'object' && answerScore('overlap') < 60) conditions.push('手持ちの商品では代替できない違いを、最低1つ説明できること。');
  if (state.category === 'subscription' && answerScore('substitute') < 60) conditions.push('無料版・既存契約で代替できない機能を1つ特定すること。');
  if (state.category === 'food' && answerScore('specialness') < 60) conditions.push('普段との差額を払う理由が、空腹や勢い以外にあること。');
  if (state.category === 'experience' && answerScore('uniqueness') < 60) conditions.push('より安い代替案では得られない体験を1つ説明できること。');
  if (state.hesitation === 'compare' && answerScore('candidateWinner') < 70) conditions.push('最優先条件を1つ決め、その条件で今回の候補が勝つこと。');
  if (state.hesitation === 'timing' && answerScore('waitCost') < 55) conditions.push('今買わないことで失う具体的な価値があること。');

  if (conditions.length === 0) conditions.push('入力した使用・体験の見込みが現実的であること。この条件が崩れなければ購入して構いません。');
  return conditions.slice(0, 4);
}

function buildNextAction(decision) {
  if (decision.type === 'good') {
    return {
      title: '購入前の最終確認だけして、決める',
      text: '返品条件・保証・総支払額を確認し、問題がなければ購入に進んでよい状態です。',
      icon: '✓'
    };
  }
  if (decision.type === 'try') {
    return {
      title: '最小サイズで試す',
      text: 'レンタル、無料体験、試着、店頭体験、小容量、1か月契約など、失敗コストの小さい方法を選んでください。',
      icon: '↗'
    };
  }
  if (decision.type === 'bad') {
    return {
      title: decision.verdict.includes('今月') || decision.verdict.includes('今は') ? '購入日ではなく、予算確保日を決める' : '商品ページを閉じる',
      text: decision.verdict.includes('今月') || decision.verdict.includes('今は')
        ? '商品を否定する必要はありません。購入専用の予算が確保できた時点で、もう一度判定してください。'
        : '今回は見送りにして、同じ目的の買い物が必要になったときだけ再検討してください。',
      icon: '×'
    };
  }
  if (decision.verdict.includes('待つ') || decision.verdict.includes('保留')) {
    return {
      title: 'カレンダーに再判定日だけ決める',
      text: '72時間後に、セールや商品ページを見ずに「まだ欲しいか」を確認してください。欲しさが残れば条件を再確認します。',
      icon: '◷'
    };
  }
  if (decision.verdict.includes('比較')) {
    return {
      title: '比較軸を1つに絞る',
      text: '候補を増やさず、「自分が絶対に譲れない条件」を1つ決め、その条件で勝つものを選んでください。',
      icon: '⇄'
    };
  }
  return {
    title: '買ってよい条件を1つだけ確認する',
    text: '下の条件のうち、最も不確かな1つを確認できれば、購入または見送りを決められます。',
    icon: '→'
  };
}

function scoreLabel(score) {
  if (score >= 75) return '高い';
  if (score >= 50) return '中程度';
  return '低い';
}

function renderAxes(decision) {
  const axes = [
    { name: '家計安全性', score: decision.budget },
    { name: '得られる価値', score: decision.value },
    { name: '実現性', score: decision.feasibility },
    { name: '冷静さ', score: decision.calmness }
  ];
  const container = document.getElementById('axisList');
  container.replaceChildren();

  axes.forEach((axis) => {
    const row = document.createElement('div');
    row.className = 'axis-row';
    const name = document.createElement('span');
    name.className = 'axis-name';
    name.textContent = axis.name;
    const track = document.createElement('div');
    track.className = 'axis-track';
    const fill = document.createElement('div');
    fill.className = 'axis-fill';
    fill.style.width = `${clamp(axis.score, 0, 100)}%`;
    track.appendChild(fill);
    const label = document.createElement('span');
    label.className = 'axis-label';
    label.textContent = scoreLabel(axis.score);
    row.append(name, track, label);
    container.appendChild(row);
  });
}

function appendList(id, items) {
  const list = document.getElementById(id);
  list.replaceChildren();
  items.forEach((item) => {
    const li = document.createElement('li');
    li.textContent = item;
    list.appendChild(li);
  });
}

function renderAnswerReview() {
  const dl = document.getElementById('answerReviewList');
  dl.replaceChildren();
  const entries = [
    ['商品・体験', state.itemName],
    ['種類', categoryLabels[state.category]],
    [state.category === 'subscription' ? '月額料金' : '金額', yen(state.price)],
    ['主な迷い', hesitationLabels[state.hesitation]],
    ...state.questions.map((question) => [question.title, state.answers[question.id]?.label || '未回答'])
  ];

  entries.forEach(([key, value]) => {
    const dt = document.createElement('dt');
    dt.textContent = key;
    const dd = document.createElement('dd');
    dd.textContent = value;
    dl.append(dt, dd);
  });
}

function renderResult() {
  const decision = makeDecision();
  const diagnosis = diagnose(decision);
  const cost = categoryCostView();
  const next = buildNextAction(decision);
  const verdictCard = document.getElementById('verdictCard');

  verdictCard.className = `verdict-card ${decision.type}`;
  document.getElementById('verdictText').textContent = decision.verdict;
  document.getElementById('verdictTag').textContent = decision.tag;
  document.getElementById('verdictSummary').textContent = `${state.itemName}について、${decision.summary}`;
  document.getElementById('diagnosisTitle').textContent = diagnosis.title;
  document.getElementById('diagnosisText').textContent = diagnosis.text;
  document.getElementById('costHeadline').textContent = cost.headline;
  document.getElementById('costDescription').textContent = cost.description;
  document.getElementById('nextActionTitle').textContent = next.title;
  document.getElementById('nextActionText').textContent = next.text;
  document.getElementById('actionIcon').textContent = next.icon;

  renderAxes(decision);
  appendList('reasonList', buildReasons(decision));
  appendList('conditionList', buildConditions(decision));
  renderAnswerReview();
  setStep(4);
}

function loadSample() {
  form.reset();
  document.getElementById('itemName').value = 'Oura Ring';
  document.querySelector('input[name="category"][value="object"]').checked = true;
  document.getElementById('price').value = '59800';
  updatePriceCopy();
  state.itemName = 'Oura Ring';
  state.category = 'object';
  state.price = 59800;
  document.querySelector('input[name="hesitation"][value="price"]').checked = true;
  state.hesitation = 'price';
  buildQuestions();
  state.answers = {
    budget: { value: 'adjust', label: '他の出費を少し調整すれば払える', score: 72 },
    wantedDays: { value: 'weeks', label: '1〜4週間', score: 72 },
    usageFrequency: { value: 'daily', label: 'ほぼ毎日', score: 100, usesPerYear: 365 },
    overlap: { value: 'clearDifference', label: 'あるが、違いと買い替える理由は明確', score: 78 },
    priceAcceptance: { value: 'mostly', label: '少し迷うが、価格は許容できる', score: 72 },
    priorityTradeoff: { value: 'small', label: '小さな出費を少し控える程度', score: 75 }
  };
  renderResult();
}

function restart() {
  form.reset();
  state.step = 1;
  state.questionIndex = 0;
  state.itemName = '';
  state.category = '';
  state.price = 0;
  state.hesitation = '';
  state.answers = {};
  state.questions = [];
  updatePriceCopy();
  document.getElementById('step1Error').textContent = '';
  document.getElementById('step2Error').textContent = '';
  questionError.textContent = '';
  setStep(1);
}

form.addEventListener('change', (event) => {
  if (event.target.name === 'category') updatePriceCopy();
});

document.querySelectorAll('[data-next]').forEach((button) => {
  button.addEventListener('click', () => {
    const next = Number(button.dataset.next);
    if (next === 2 && !validateStep1()) return;
    if (next === 3) {
      if (!validateStep2()) return;
      buildQuestions();
      renderQuestion();
    }
    setStep(next);
  });
});

document.querySelectorAll('[data-back]').forEach((button) => {
  button.addEventListener('click', () => setStep(Number(button.dataset.back)));
});

questionNextButton.addEventListener('click', () => {
  if (!saveCurrentAnswer()) return;
  if (state.questionIndex >= state.questions.length - 1) {
    renderResult();
    return;
  }
  state.questionIndex += 1;
  renderQuestion();
});

questionBackButton.addEventListener('click', () => {
  if (state.questionIndex === 0) {
    setStep(2);
    return;
  }
  state.questionIndex -= 1;
  renderQuestion();
});

sampleButton.addEventListener('click', loadSample);
restartButton.addEventListener('click', restart);
form.addEventListener('submit', (event) => event.preventDefault());
