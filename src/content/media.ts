/**
 * Галерея и крупные изображения страниц.
 * Файлы лежат в public/media/. Полный реестр — public/media/media-manifest.json.
 */

export type MediaItem = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

/** Зал бассейна МГИК, где проходят занятия PRIME SWIM. */
export const heroImage: MediaItem = {
  src: '/media/pool/mgik-pool-lanes.jpg',
  alt: 'Бассейн МГИК в Химках: дорожки, стартовые тумбы и панорамное остекление зала, где проходят занятия PRIME SWIM',
  width: 1050,
  height: 1400,
};

/** Обрезка того же снимка для экранов уже 64rem: node scripts/make-hero-crop.mjs. */
export const heroImageNarrow: MediaItem & { media: string } = {
  src: '/media/pool/mgik-pool-lanes-4x3.jpg',
  alt: heroImage.alt,
  width: 1000,
  height: 750,
  media: '(max-width: 63.99rem)',
};

/*
  ТАЛИСМАНА ЗДЕСЬ БОЛЬШЕ НЕТ, И ЭТО НЕ ПРОПУСК.

  Объёмная косатка живёт четырьмя файлами — два размера на два формата, —
  и в MediaItem с одним `src` они не укладываются. Раскладку и разметку
  держит components/MascotOrca.tsx, файлы собираются командой
  `node scripts/make-mascot-web.mjs` из выреза в media-source/brand/.

  Запись с одним путём и пустым alt, стоявшая тут раньше, ничего не
  описывала и никем не читалась — реестр, который врёт, хуже отсутствующего.

  Прежний талисман (мультяшная косатка в шапочке) лежит там же,
  `orca-v1.webp`; почему он снят — в docs/brand-prime-orca.md.
*/
/** Фотографии бассейна МГИК. */
export const poolImages: MediaItem[] = [
  {
    src: '/media/pool/mgik-pool-flags.jpg',
    alt: 'Зал бассейна МГИК с флажками поворота над водой и электронным табло',
    width: 1050,
    height: 1400,
  },
  {
    src: '/media/pool/mgik-pool-starting-blocks.jpg',
    alt: 'Ряд стартовых тумб вдоль бортика бассейна МГИК, отражение в спокойной воде',
    width: 1050,
    height: 1400,
  },
  {
    src: '/media/pool/mgik-pool-window-view.jpg',
    alt: 'Групповое занятие в бассейне МГИК: пловцы на дорожках, вид из холла через стеклянную стену',
    width: 960,
    height: 1280,
  },
];

/** Корпус бассейна — ориентир при проходе от КПП. */
export const venueBuildingImage: MediaItem = {
  src: '/media/pool/mgik-building.jpg',
  alt: 'Здание бассейна МГИК в Химках: белый корпус с синей отделкой и арочной крышей',
  width: 1400,
  height: 788,
};

/** Фотографии здания и входа — помогают родителю найти бассейн. */
export const venueImages: MediaItem[] = [
  venueBuildingImage,
  {
    src: '/media/pool/mgik-entrance-gate.jpg',
    /*
      Именно центральный КПП со стороны Библиотечной улицы — подтверждено
      владельцем 31 августа 2026. Раньше подпись говорила просто «вход на
      территорию»: пунктов пропуска два, и по такой подписи родитель не мог
      понять, тот ли это, который он видит перед собой.
    */
    alt: 'Центральная проходная Московского государственного института культуры со стороны Библиотечной улицы',
    width: 1400,
    height: 630,
  },
];

/** Галерея «PRIME SWIM в жизни». */
export const galleryImages: MediaItem[] = [
  /*
    Семь кадров с тренировки в МГИК — собственные, снятые на этой площадке.
    Получены 26.10.2026; владелец подтвердил 27.10.2026, что согласие
    родителей на публикацию есть и что это тренировка PRIME SWIM. Площадку
    узнаём по залу: белые тумбы с синим верхом, флажки, стальные фермы
    крыши и панорамные окна — как на снимках бассейна выше.

    Стоят первыми намеренно: раздел «PRIME SWIM в жизни» должен начинаться
    с кадров из того бассейна, куда придёт ребёнок, а не с наград и
    выездных соревнований. Остальные кадры ниже сняты на других площадках.
    Метаданные (EXIF, GPS, XMP) из файлов вырезаны.
  */
  {
    src: '/media/gallery/mgik-coach-led-warmup-december.jpg',
    alt: 'Тренер PRIME SWIM показывает упражнение на разминке у бассейна МГИК, дети повторяют',
    width: 720,
    height: 540,
  },
  {
    src: '/media/gallery/mgik-coach-explains-at-edge-december.jpg',
    alt: 'Тренер PRIME SWIM объясняет упражнение группе у бортика бассейна МГИК',
    width: 720,
    height: 960,
  },
  {
    src: '/media/gallery/mgik-coach-by-lane-december.jpg',
    alt: 'Тренер PRIME SWIM показывает движение рукой с бортика бассейна МГИК',
    width: 720,
    height: 960,
  },
  {
    src: '/media/gallery/mgik-swim-stroke-december.jpg',
    alt: 'Пловец делает гребок на дорожке бассейна МГИК, тренер наблюдает с бортика',
    width: 720,
    height: 960,
  },
  {
    src: '/media/gallery/mgik-warmup-close.jpg',
    alt: 'Дети в шапочках и очках поднимают руки на разминке у шкафчиков в бассейне МГИК перед тренировкой PRIME SWIM',
    width: 1125,
    height: 1500,
  },
  {
    src: '/media/gallery/mgik-warmup-blocks.jpg',
    alt: 'Группа PRIME SWIM на разминке у стартовых тумб бассейна МГИК: дети приседают, взрослый показывает упражнение',
    width: 1125,
    height: 1500,
  },
  {
    src: '/media/gallery/mgik-warmup-deck.jpg',
    alt: 'Группа PRIME SWIM на разминке вдоль бортика бассейна МГИК: дети стоят с поднятыми руками перед тренировкой',
    width: 1125,
    height: 1500,
  },
  {
    src: '/media/gallery/mgik-kids-at-edge-kickboards.jpg',
    alt: 'Дети держатся за бортик с досками для плавания в бассейне МГИК',
    width: 1125,
    height: 1500,
  },
  {
    src: '/media/gallery/mgik-lanes-swimmers-edge.jpg',
    alt: 'Тренировка PRIME SWIM: дети плывут по дорожкам бассейна МГИК, двое отдыхают у бортика',
    width: 1125,
    height: 1500,
  },
  {
    src: '/media/gallery/mgik-lanes-swimmers-roof.jpg',
    alt: 'Зал бассейна МГИК во время тренировки: дети плывут по дорожкам под стальными фермами крыши',
    width: 1125,
    height: 1500,
  },
  {
    src: '/media/gallery/mgik-lanes-single-swimmer.jpg',
    alt: 'Тренировка PRIME SWIM: пловец на дорожке бассейна МГИК, вид от бортика вдоль разделительной дорожки',
    width: 1125,
    height: 1500,
  },
  {
    src: '/media/gallery/award-handshake.jpg',
    alt: 'Тренер пожимает руку юному пловцу с медалью после соревнований',
    width: 934,
    height: 1400,
  },
  {
    src: '/media/gallery/award-medals.jpg',
    alt: 'Тренер надевает медаль девочке в шапочке для плавания на награждении',
    width: 934,
    height: 1400,
  },
  {
    src: '/media/gallery/award-diplomas.jpg',
    alt: 'Группа юных пловцов с дипломами и тренер после соревнований в бассейне',
    width: 1280,
    height: 960,
  },
  {
    src: '/media/gallery/flag-wall-lineup.jpg',
    alt: 'Юные пловцы на бортике бассейна перед тренировкой, на стене баннер с гербом и флагом России',
    width: 1500,
    height: 997,
  },
  {
    src: '/media/gallery/tolyatti-team-poolside.jpg',
    alt: 'Команда PRIME SWIM у бассейна на соревнованиях в Тольятти',
    width: 1500,
    height: 1125,
  },
  {
    src: '/media/gallery/young-group-thumbs-up.jpg',
    alt: 'Группа юных пловцов с ластами показывает большой палец у бортика бассейна',
    width: 1280,
    height: 960,
  },
  {
    src: '/media/gallery/kids-cheering-in-water.jpg',
    alt: 'Дети поднимают руки в воде во время занятия в бассейне',
    width: 1125,
    height: 1500,
  },
  {
    src: '/media/gallery/coach-poolside-fins.jpg',
    alt: 'Тренер наблюдает за группой детей с ластами у бортика',
    width: 1086,
    height: 1448,
  },
  {
    src: '/media/gallery/two-kids-goggles-thumbs-up.jpg',
    alt: 'Два пловца в воде показывают большой палец в ярких очках для плавания',
    width: 1280,
    height: 960,
  },
  {
    src: '/media/gallery/coach-briefing-at-blocks.jpg',
    alt: 'Тренер инструктирует группу детей у стартовых тумб перед заплывом',
    width: 1500,
    height: 1125,
  },
  {
    src: '/media/gallery/coach-with-young-swimmers.jpg',
    alt: 'Тренер идёт вдоль бортика с группой маленьких пловцов',
    width: 1500,
    height: 1125,
  },
  {
    src: '/media/gallery/kickboard-drill-lineup.jpg',
    alt: 'Дети отрабатывают технику ног с досками у бортика бассейна',
    width: 960,
    height: 1280,
  },
  {
    src: '/media/gallery/teen-swimmers-long-fins.jpg',
    alt: 'Двое взрослых пловцов надевают длинные ласты перед тренировкой',
    width: 960,
    height: 1280,
  },
  {
    src: '/media/gallery/kids-yellow-kickboards.jpg',
    alt: 'Группа детей с жёлтыми досками для плавания выстроилась у бассейна',
    width: 960,
    height: 1280,
  },
  {
    src: '/media/gallery/two-girls-portrait.jpg',
    alt: 'Две девочки в шапочках и очках для плавания сидят на бортике',
    width: 1125,
    height: 1500,
  },
  {
    src: '/media/gallery/two-boys-heart-hands.jpg',
    alt: 'Два мальчика в шапочках для плавания складывают руки в форме сердца',
    width: 1125,
    height: 1500,
  },
  {
    src: '/media/gallery/pool-noodle-drill.jpg',
    alt: 'Дети плывут с нудлами между ног во время занятия',
    width: 960,
    height: 1280,
  },
  {
    src: '/media/gallery/two-girls-pink-fins.jpg',
    alt: 'Две девочки обнимаются, держа розовые ласты, и показывают большой палец',
    width: 960,
    height: 1280,
  },
  {
    src: '/media/gallery/medal-coach-highfive.jpg',
    alt: 'Тренер поздравляет подростка с медалью после соревнований',
    width: 1000,
    height: 1500,
  },
  {
    src: '/media/gallery/teens-celebrating-medals.jpg',
    alt: 'Подростки с медалями радуются победе на соревнованиях',
    width: 1000,
    height: 1500,
  },
  {
    src: '/media/gallery/team-group-competition.jpg',
    alt: 'Команда подростков позирует у бассейна на соревнованиях',
    width: 1125,
    height: 1500,
  },
  {
    src: '/media/gallery/competition-pool-wide.jpg',
    alt: 'Пловцы на дорожках большого бассейна во время соревнований',
    width: 1125,
    height: 1500,
  },
  {
    src: '/media/gallery/team-ice-skating.jpg',
    alt: 'Команда PRIME SWIM на катке с тренером в новогодней шапке',
    width: 960,
    height: 1280,
  },
];

/**
 * УМЕНЬШЕННЫЕ КОПИИ.
 *
 * На статике нет сервера, который пересжимал бы картинки: свой загрузчик
 * умеет только приклеивать basePath, вариантов по ширине не создаёт и srcset
 * не отдаёт (см. next.config.ts). То есть каждый посетитель скачивал полный
 * архивный кадр шириной 1280–1500 px, чтобы увидеть его в колонке 357 px.
 *
 * Поэтому копии сделаны заранее и лежат готовыми в media/preview:
 *
 *   preview/tiles  — квадраты 560×560 для восьми плиток главной, обрезка
 *                    вшита в файл (смещена вверх: лица в верхней трети);
 *   preview/grid   — кадры галереи шириной 720, пропорции сохранены;
 *   preview/venue  — снимки бассейна и здания для главной и /bassein/.
 *
 * Оригиналы остаются на месте и никуда не деваются — из них эти копии и
 * пересобираются. Рецепт и точные параметры — в public/media/preview/README.md.
 *
 * Размеры копий не вписаны руками, а считаются из оригинала тем же правилом,
 * что и при генерации: так подпись и пропорции не разъедутся, если снимок
 * заменят на другой.
 */
function derivative(
  image: MediaItem,
  folder: 'grid' | 'venue',
  targetWidth: number,
): MediaItem {
  // никогда не увеличиваем: апскейл добавляет байты и не добавляет резкости
  const width = Math.min(targetWidth, image.width);

  return {
    src: image.src.replace(/^\/media\/[a-z-]+\//, `/media/preview/${folder}/`),
    alt: image.alt,
    width,
    height: Math.round((image.height * width) / image.width),
  };
}

/**
 * Восемь кадров для главной.
 *
 * Не первые восемь из массива, а отобранные: будни в воде, работа тренера
 * с группой и результат на соревнованиях — по каждому сюжету понятно, что
 * происходит. Родителю на главной нужен не архив, а доказательство, что
 * школа настоящая; весь набор лежит на /galereya/.
 *
 * Кадры, где крупный настенный баннер забирает половину плитки, сюда не
 * берутся: в квадратной обрезке от снимка остаётся текст на стене, а не
 * дети в воде. В самой галерее они остаются — там кадр показан целиком.
 * Это то же правило, по которому из видео отобраны три клипа из шести.
 *
 * ДВА КАДРА ЗАМЕНЕНЫ 13 сентября 2026 по тому же правилу, только про свет,
 * а не про баннеры. `award-handshake` и `teens-celebrating-medals` сняты в
 * коридоре при верхнем лампном свете: в квадрате от них остаются кафель,
 * тень и полуодетые подростки — сюжет «соревнования» по ним не читается, а
 * общее впечатление от сетки падает до уровня родительского чата. На их
 * месте `two-girls-pink-fins` (медали, бортик, дневной свет) и
 * `teen-swimmers-long-fins` (взрослая группа с лопатками у воды). Первый
 * сохраняет довод про старты, второй — про то, что школа работает и с
 * подростками, а не только с малышами. Оба остались в полной галерее.
 *
 * Меняя этот список, пересоберите плитки:
 *   node scripts/make-gallery-tiles.mjs
 * Без этого страница запросит файл, которого нет, и картинка будет битой —
 * <picture> на 404 к запасному варианту не откатывается.
 */
/*
  ЧЕТЫРЕ ПЕРВЫХ КАДРА — МГИК, 27 октября 2026. Это снимки с тренировки в
  нашем бассейне (разминка, дети у бортика, две дорожки с пловцами) —
  родителю на главной важнее всего видеть, куда придёт ребёнок. Они
  заменили четыре кадра с других площадок: `team-group-competition`
  (выездные соревнования), `two-girls-pink-fins` (награждение),
  `teen-swimmers-long-fins` (взрослая группа в другом бассейне) и
  `kids-yellow-kickboards` (тема досок теперь у снимка детей у бортика).
  Все четыре остаются в полной галерее. Из трёх почти одинаковых кадров
  дорожек взяты два разных — без пары-двойника.
*/
const highlightSources = [
  '/media/gallery/mgik-warmup-close.jpg',
  '/media/gallery/mgik-kids-at-edge-kickboards.jpg',
  '/media/gallery/mgik-lanes-swimmers-edge.jpg',
  '/media/gallery/mgik-lanes-single-swimmer.jpg',
  '/media/gallery/coach-briefing-at-blocks.jpg',
  '/media/gallery/kickboard-drill-lineup.jpg',
  '/media/gallery/coach-with-young-swimmers.jpg',
  '/media/gallery/two-kids-goggles-thumbs-up.jpg',
];

/** Сторона квадратной плитки. 276 px на десктопе при 2x — 552, берём 560. */
const TILE_SIZE = 560;

export const galleryHighlights: MediaItem[] = highlightSources
  .map((src) => {
    const original = galleryImages.find((image) => image.src === src);
    if (!original) return null;

    return {
      src: src.replace('/media/gallery/', '/media/preview/tiles/'),
      alt: original.alt,
      width: TILE_SIZE,
      height: TILE_SIZE,
    };
  })
  .filter((image): image is MediaItem => Boolean(image));

/**
 * Сетка галереи. Колонка занимает максимум 357 px на десктопе и 171 px на
 * телефоне, поэтому 720 — это ровно двойная плотность и запас на всё
 * остальное. Двадцать три кадра весили 4 871 KB, стали 2 323 KB.
 */
export const galleryGridImages: MediaItem[] = galleryImages.map((image) =>
  derivative(image, 'grid', 720),
);

/**
 * Крупная плитка на странице бассейна. Показывается примерно в 560 px, а
 * оригинал всего 1050 px — уменьшенная копия шире не получится, поэтому
 * здесь остаётся исходный файл.
 *
 * Вынесено отдельным экспортом, а не берётся в компоненте как poolImages[0]:
 * от того, какой файл сюда попадёт, зависит, для какого нужна AVIF-пара, и
 * это проверяет media.test.ts. Индекс в компоненте тест бы не увидел.
 */
export const poolMainImage: MediaItem = poolImages[0];

/**
 * Остальные снимки зала — уменьшенными копиями: они идут мелкими плитками
 * примерно в 270 px, где оригинал избыточен вчетверо.
 */
export const poolPreviewImages: MediaItem[] = poolImages
  .slice(1)
  .map((image) => derivative(image, 'venue', 720));

/**
 * Здание и ворота. Обрезаны в 4:3 — ровно так они и показываются и на
 * главной, и на /bassein/, поэтому одна копия работает в обоих местах.
 */
export const venueBuildingPreview: MediaItem = {
  ...derivative(venueBuildingImage, 'venue', 720),
  width: 720,
  height: 540,
};

export const venuePreviewImages: MediaItem[] = venueImages.map((image) => ({
  ...derivative(image, 'venue', 720),
  width: 720,
  height: 540,
}));

export type VideoItem = {
  src: string;
  poster: string;
  alt: string;
  width: number;
  height: number;
};

/** Дальний общий план второго заплыва, без звука. */
export const rodinaCompetitionVideo: VideoItem = {
  src: '/media/video/rodina-competition-2026-12-12.mp4',
  poster: '/media/video/rodina-competition-2026-12-12-poster.jpg',
  alt: 'Второй заплыв соревнований в большой ванне СК «Родина»',
  width: 360,
  height: 640,
};

/**
 * Видео с тренировок для галереи «PRIME SWIM в жизни».
 * Из шести присланных клипов выбраны три: старт с тумб, разбор техники у
 * бортика и обход тренера с группой — без политической рекламы на фоне
 * (баннер партии на кадре с бортика), без футбола на выезде (не про
 * плавание) и без клипа с вопросом-ответом для соцсетей (реплика обрывается
 * на кадре, вне приложения не читается).
 */
/** Запись подготовки к старту на тренировке. */
export const startsDrillVideo: VideoItem = {
  src: '/media/video/starts-drill.mp4',
  poster: '/media/video/starts-drill-poster.jpg',
  alt: 'Дети готовятся к старту с тумб на тренировке',
  width: 720,
  height: 1280,
};

export const galleryVideos: VideoItem[] = [
  startsDrillVideo,
  {
    src: '/media/video/coach-poolside.mp4',
    poster: '/media/video/coach-poolside-poster.jpg',
    alt: 'Тренер идёт вдоль бортика и разбирает технику с группой в воде',
    width: 720,
    height: 1280,
  },
  {
    src: '/media/video/coach-demo.mp4',
    poster: '/media/video/coach-demo-poster.jpg',
    alt: 'Тренер объясняет упражнение перед началом заплыва',
    width: 720,
    height: 1280,
  },
];

/**
 * Видео-знакомство с тренером.
 *
 * Снято вертикально, на телефон, со своим титром — это не постановочный
 * ролик, а тот же формат, в котором школа говорит с родителями в соцсетях.
 * Стоит на главной, в блоке о тренере: там как раз вопрос «кто будет стоять
 * у бортика», и лучший ответ на него — сам человек.
 *
 * В galleryVideos не кладётся: там клипы с тренировок, а это обращение.
 */
export const coachIntroVideo: VideoItem = {
  src: '/media/video/coach-intro.mp4',
  poster: '/media/video/coach-intro-poster.jpg',
  alt: 'Тренер Ярослав Овченков рассказывает о школе плавания PRIME SWIM',
  width: 720,
  height: 1280,
};

/** Логотип школы. */
export const logo: MediaItem = {
  src: '/media/brand/prime-swim-logo.jpg',
  alt: 'Логотип школы плавания PRIME SWIM',
  width: 1400,
  height: 1400,
};

/** Постер главной: один файл для карточки программы и видео шириной до 260 px. */
export const homeCoachPoster: MediaItem = {
  src: '/media/video/coach-intro-home-poster.jpg',
  alt: coachIntroVideo.alt,
  width: 540,
  height: 960,
};
