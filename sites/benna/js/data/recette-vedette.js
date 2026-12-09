const texte = (fr, ar, en) => ({ fr, ar, en });

export const couscousSeptLegumes = {
  id: 'couscous-sept-legumes', c: 'dz', cat: 'plat', kind: 'sale',
  prep: 30, cook: 90, diff: 3, serves: 6, tags: ['fete', 'sans-four'], eq: ['couscoussier'],
  t: texte('Couscous aux sept légumes', 'كسكس بسبعة خضار', 'Seven-vegetable couscous'),
  d: texte(
    'Une semoule légère cuite deux fois à la vapeur, de l’épaule d’agneau fondante et sept légumes dans un bouillon au paprika.',
    'كسكس خفيف يُفوّر مرتين مع كتف الغنم الطري وسبعة أنواع من الخضر في مرق بالفلفل الأحمر الحلو.',
    'Light, twice-steamed couscous with tender lamb shoulder and seven vegetables in a paprika broth.',
  ),
  ing: [
    ['#', 'sauce'], ['agneau', 900, 'g'], ['oignon', 150, 'g'], ['tomate', 250, 'g'],
    ['carotte', 350, 'g'], ['navet', 300, 'g'], ['courgette', 350, 'g'], ['potiron', 350, 'g'],
    ['chou', 250, 'g'], ['pois-chiches-cuits', 200, 'g'], ['huile', 30, 'ml'],
    ['concentre-tomate', 25, 'g'], ['ras-el-hanout', 2, 'cc'], ['paprika', 2, 'cc'],
    ['poivre-noir', 0.5, 'cc'], ['sel', 8, 'g'], ['eau', 1700, 'ml'],
    ['#', 'semoule'], ['couscous', 500, 'g'], ['eau', 300, 'ml'], ['huile', 15, 'ml'],
    ['sel', 4, 'g'], ['beurre', 35, 'g'],
  ],
  steps: [
    { img: 'couscous-preparer', ...texte(
      'Hachez l’oignon et râpez les tomates. Épluchez les carottes et les navets. Coupez-les en gros morceaux. Coupez le chou, le potiron et les courgettes séparément. Égouttez les pois chiches.',
      'افرُم البصل وابشر الطماطم. قشّر الجزر واللفت وقطّعهما قطعًا كبيرة. قطّع الملفوف واليقطين والكوسة كلًّا على حدة. صفِّ الحمص.',
      'Chop the onion and grate the tomatoes. Peel the carrots and turnips and cut them into large chunks. Cut the cabbage, pumpkin and zucchini separately. Drain the chickpeas.',
    ) },
    { img: 'couscous-dorer', m: 8, ...texte(
      'Chauffez l’huile de la sauce au fond du couscoussier. Faites dorer l’agneau en gros cubes sur deux faces, puis ajoutez l’oignon. Mélangez avec le concentré, les tomates, les épices et le sel de la sauce.',
      'سخّن زيت المرق في أسفل الكسكاس. حمّر قطع اللحم الكبيرة من جهتين ثم أضف البصل. أضف معجون الطماطم والطماطم والتوابل وملح المرق واخلط.',
      'Heat the broth oil in the bottom of the couscous steamer. Brown the large lamb cubes on two sides, then add the onion. Stir in the tomato paste, tomatoes, spices and broth salt.',
    ) },
    { m: 45, ...texte(
      'Ajoutez l’eau du bouillon et portez à frémissement. Couvrez à demi et laissez mijoter sur feu doux pendant 45 minutes. La viande doit commencer à céder sous la fourchette avant d’ajouter les légumes.',
      'أضف ماء المرق واتركه يغلي برفق. غطّ القدر جزئيًا واتركه على نار هادئة مدة 45 دقيقة. يجب أن يبدأ اللحم في الطراوة عند وخزه بالشوكة قبل إضافة الخضر.',
      'Add the broth water and bring to a simmer. Partly cover and cook over low heat for 45 minutes. The lamb should be starting to yield to a fork before you add the vegetables.',
    ) },
    { img: 'couscous-vapeur', m: 15, ...texte(
      'Ajoutez le chou, les navets et les carottes à la marmite. Pendant que le bouillon frémit, mélangez les grains de couscous avec l’huile et la moitié de l’eau salée réservée à la semoule. Laissez gonfler 10 minutes, égrenez, puis cuisez 15 minutes dans le panier vapeur, à compter du passage de la vapeur.',
      'أضف الملفوف واللفت والجزر إلى القدر. أثناء غليان المرق برفق، اخلط حبات الكسكس مع الزيت ونصف الماء المملح المخصّص للكسكس. اتركه 10 دقائق ليتشرّب، ثم فكّك الحبات وفوّره 15 دقيقة بدءًا من تصاعد البخار.',
      'Add the cabbage, turnips and carrots to the broth. While it simmers, mix the couscous with its oil and half its salted water. Let it absorb for 10 minutes, break up the grains, then steam for 15 minutes from when the steam rises through.',
    ), tip: texte(
      'Le fond du panier doit rester au-dessus du bouillon pour que la semoule cuise à la vapeur.',
      'أبقِ قاع سلة التفوير فوق المرق حتى ينضج الكسكس بالبخار.',
      'Keep the bottom of the basket above the broth so the grains steam.',
    ) },
    { g: 'egrainer', m: 15, ...texte(
      'Ajoutez les courgettes, le potiron et les pois chiches à la marmite. Versez la semoule dans un grand plat. Répartissez le reste de son eau salée, séparez les grains à la fourchette et remettez-les à la vapeur pendant 15 minutes.',
      'أضف الكوسة واليقطين والحمص إلى القدر. اسكب الكسكس في طبق واسع. وزّع بقية مائه المملّح وفكّك الحبات بالشوكة ثم فوّر الكسكس 15 دقيقة أخرى.',
      'Add the zucchini, pumpkin and chickpeas to the broth. Turn the couscous into a wide dish, sprinkle with the rest of its salted water and separate the grains with a fork. Steam for a further 15 minutes.',
    ) },
    { img: 'couscous-dresser', ...texte(
      'Vérifiez que l’agneau se défait facilement et qu’un couteau traverse les légumes sans résistance. Égrainez le couscous à la fourchette avec le beurre. Disposez la viande et les légumes sur les grains et servez le bouillon à part.',
      'تأكّد من طراوة اللحم ومن أن السكين تخترق الخضر بسهولة. فكّك حبات الكسكس بالشوكة مع الزبدة. رتّب اللحم والخضر فوق الكسكس وقدّم المرق على حدة.',
      'Check that the lamb pulls apart easily and a knife slips through the vegetables. Fluff the couscous with a fork and the butter. Arrange the lamb and vegetables on top and serve the broth separately.',
    ) },
  ],
};
