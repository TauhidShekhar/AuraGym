import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = 'e:\\All My Website 2027\\AuraGym';
const USER_UPLOADED = 'C:\\Users\\Dell\\.gemini\\antigravity\\brain\\d6c6841d-2911-4d42-9a5f-e71a3116aec8\\.user_uploaded';
const SRC_ASSETS = path.join(ROOT, 'client', 'src', 'assets', 'images');
const PUBLIC_WEBSITE = path.join(ROOT, 'client', 'public', 'images', 'website');
const PUBLIC_GALLERY = path.join(ROOT, 'client', 'public', 'images', 'gallery');
const MANIFEST_PATH = path.join(ROOT, 'server', 'scripts', 'image-manifest.json');

fs.mkdirSync(PUBLIC_WEBSITE, { recursive: true });
fs.mkdirSync(PUBLIC_GALLERY, { recursive: true });

const ASSETS = [
  // Newly provided gym photographs (15)
  {
    src: path.join(USER_UPLOADED, 'media_1796214212067_584b65ea.jpg'),
    seoBase: 'aura-gym-luxury-strength-studio-interior',
    ext: '.jpg',
    target: 'website',
    cloudinaryFolder: 'auragym/website/hero',
    galleryFolder: 'auragym/gallery/interior',
    title: 'Warm-Lit Strength & Cable Studio',
    caption: 'Architectural dark strength studio with dual cable pulleys, dumbbells, and amber perimeter lighting.',
    description: 'Clean luxury training floor featuring precision cable towers, adjustable benches, dumbbell racks, and full wall mirrors.',
    altText: 'Aura Gym luxury strength and cable studio illuminated by warm linear LED lighting',
    category: 'Gym Interior',
    usageSection: 'Homepage Hero',
    tags: ['interior', 'cable-machines', 'luxury-gym'],
    featured: true,
    isPublished: true,
    displayOrder: 1,
  },
  {
    src: path.join(USER_UPLOADED, 'media_1796214212053_b46e5c96.jpg'),
    seoBase: 'aura-gym-free-weights-dumbbell-zone',
    ext: '.jpg',
    target: 'website',
    cloudinaryFolder: 'auragym/website/about',
    galleryFolder: 'auragym/gallery/interior',
    title: 'Free Weights & Dumbbell Lounge',
    caption: 'Knurled pro-style dumbbell racks paired with heavy-duty adjustable benches under warm concrete uplighting.',
    description: 'Focused iron strength wing designed for bodybuilding, progressive hypertrophy, and heavy pressing mechanics.',
    altText: 'Aura Gym free weights zone with adjustable leather benches and full dumbbell rack',
    category: 'Gym Interior',
    usageSection: 'About Section',
    tags: ['free-weights', 'dumbbells', 'benches'],
    featured: true,
    isPublished: true,
    displayOrder: 2,
  },
  {
    src: path.join(USER_UPLOADED, 'media_1796214212056_24fdad03.jpg'),
    seoBase: 'aura-gym-cardio-corridor-interior',
    ext: '.jpg',
    target: 'website',
    cloudinaryFolder: 'auragym/website/facilities',
    galleryFolder: 'auragym/gallery/interior',
    title: 'Architectural Cardio & Endurance Hall',
    caption: 'Matte black treadmills and upright ergometers lining a cove-lit timber-floor endurance gallery.',
    description: 'Temperature-controlled cardio suite pairing quiet oak flooring with integrated recessed LED ceiling lines.',
    altText: 'Aura Gym cardio corridor with matte black treadmills, exercise bikes, and golden cove lighting',
    category: 'Gym Interior',
    usageSection: 'Facilities',
    tags: ['cardio', 'treadmills', 'interior'],
    featured: true,
    isPublished: true,
    displayOrder: 3,
  },
  {
    src: path.join(USER_UPLOADED, 'media_1796214212055_500d2ce0.jpg'),
    seoBase: 'aura-gym-power-rack-platforms',
    ext: '.jpg',
    target: 'website',
    cloudinaryFolder: 'auragym/website/programs',
    galleryFolder: 'auragym/gallery/training',
    title: 'Calibrated Competition Power Racks',
    caption: 'Heavy steel squat racks loaded with color-coded competition bumper plates and landmine stations.',
    description: 'Dedicated barbell bays built for squats, deadlifts, overhead pressing, and competition powerlifting progression.',
    altText: 'Competition power racks with calibrated red, yellow, green, and blue weight plates at Aura Gym',
    category: 'Strength Training',
    usageSection: 'Programs',
    tags: ['powerlifting', 'power-racks', 'barbell'],
    featured: true,
    isPublished: true,
    displayOrder: 4,
  },
  {
    src: path.join(USER_UPLOADED, 'media_1796214212029_8c83a83e.jpg'),
    seoBase: 'aura-gym-personal-trainer-squat-coaching',
    ext: '.jpg',
    target: 'website',
    cloudinaryFolder: 'auragym/website/trainers',
    galleryFolder: 'auragym/gallery/training',
    title: 'One-on-One Barbell Squat Coaching',
    caption: 'Certified coach guiding barbell squat bracing, bar path, and depth inside the heavy rack station.',
    description: 'Hands-on personal coaching ensuring safe biomechanics, posture control, and progressive barbell strength.',
    altText: 'Personal trainer coaching a member through barbell back squats at Aura Gym',
    category: 'Personal Training',
    usageSection: 'Trainers',
    tags: ['personal-training', 'squat', 'coaching'],
    featured: true,
    isPublished: true,
    displayOrder: 5,
  },
  {
    src: path.join(USER_UPLOADED, 'media_1796214604572_abb8d5ba.jpg'),
    seoBase: 'aura-gym-personal-training-functional-session',
    ext: '.jpg',
    target: 'website',
    cloudinaryFolder: 'auragym/website/programs',
    galleryFolder: 'auragym/gallery/training',
    title: 'Guided Mobility & Functional Coaching',
    caption: 'Personal trainer supervising lower-body lunge alignment and functional stability work.',
    description: 'Individualized coaching focused on joint alignment, balance, fat loss conditioning, and injury prevention.',
    altText: 'Coach guiding a female athlete performing forward lunges in Aura Gym',
    category: 'Personal Training',
    usageSection: 'Programs',
    tags: ['functional-training', 'mobility', 'personal-training'],
    featured: true,
    isPublished: true,
    displayOrder: 6,
  },
  {
    src: path.join(USER_UPLOADED, 'media_1796214212029_a9613ca3.jpg'),
    seoBase: 'aura-gym-group-hiit-workout',
    ext: '.jpg',
    target: 'website',
    cloudinaryFolder: 'auragym/website/programs',
    galleryFolder: 'auragym/gallery/events',
    title: 'Coach-Led Group HIIT & Conditioning Class',
    caption: 'High-energy group kettlebell and interval circuit timed beneath LED wall clocks.',
    description: 'Small-group metabolic conditioning class combining kettlebell complexes, core endurance, and aerobic intervals.',
    altText: 'Group fitness class performing kettlebell lunges during timed HIIT conditioning at Aura Gym',
    category: 'Group Training',
    usageSection: 'Programs',
    tags: ['group-training', 'hiit', 'kettlebells'],
    featured: true,
    isPublished: true,
    displayOrder: 7,
  },
  {
    src: path.join(USER_UPLOADED, 'media_1796214212046_6b22f4b1.jpg'),
    seoBase: 'aura-gym-luxury-cardio-deck',
    ext: '.jpg',
    target: 'gallery',
    cloudinaryFolder: 'auragym/website/facilities',
    galleryFolder: 'auragym/gallery/equipment',
    title: 'Evening Skylight Cardio Deck',
    caption: 'Rows of Technogym treadmills, stationary cycles, and stair climbers overlooking floor-to-ceiling glass.',
    description: 'Expansive endurance zone engineered for fat loss intervals, zone-2 heart-rate work, and marathon conditioning.',
    altText: 'Dark cardio deck with Technogym treadmills, bikes, and linear ceiling lights',
    category: 'Cardio Zone',
    usageSection: 'Gallery',
    tags: ['cardio', 'treadmills', 'technogym'],
    featured: true,
    isPublished: true,
    displayOrder: 8,
  },
  {
    src: path.join(USER_UPLOADED, 'media_1796214212034_24388674.jpg'),
    seoBase: 'aura-gym-cardio-treadmill-wing',
    ext: '.jpg',
    target: 'gallery',
    cloudinaryFolder: 'auragym/gallery/equipment',
    galleryFolder: 'auragym/gallery/equipment',
    title: 'Midnight Treadmill & Ergometer Wing',
    caption: 'Mood-lit timber cardio aisle featuring rowers, indoor bikes, and cushioned running decks.',
    description: 'Dedicated endurance corridor balanced for low-impact aerobic sessions and sprint interval training.',
    altText: 'Cardio wing with Life Fitness treadmills, spin cycles, and wooden flooring',
    category: 'Cardio Zone',
    usageSection: 'Gallery',
    tags: ['cardio', 'endurance', 'bikes'],
    featured: false,
    isPublished: true,
    displayOrder: 9,
  },
  {
    src: path.join(USER_UPLOADED, 'media_1796214212041_aa6728ab.jpg'),
    seoBase: 'aura-gym-strength-machine-floor',
    ext: '.jpg',
    target: 'gallery',
    cloudinaryFolder: 'auragym/gallery/equipment',
    galleryFolder: 'auragym/gallery/equipment',
    title: 'Selectorized Pin-Loaded Machine Floor',
    caption: 'Biomechanically aligned Neverest resistance machines for controlled hypertrophy and isolation work.',
    description: 'Precision cable and cam strength machines designed for targeted chest, back, shoulder, and core training.',
    altText: 'Row of commercial pin-loaded Neverest weight machines on shock-absorbent flooring',
    category: 'Gym Equipment',
    usageSection: 'Gallery',
    tags: ['machines', 'hypertrophy', 'equipment'],
    featured: false,
    isPublished: true,
    displayOrder: 10,
  },
  {
    src: path.join(USER_UPLOADED, 'media_1796214212053_3325bcb2.jpg'),
    seoBase: 'aura-gym-plate-loaded-leg-zone',
    ext: '.jpg',
    target: 'gallery',
    cloudinaryFolder: 'auragym/gallery/equipment',
    galleryFolder: 'auragym/gallery/equipment',
    title: 'Hammer Strength Plate-Loaded Leg Station',
    caption: 'Heavy matte-black plate-loaded leg press and V-squat stations beneath geometric ceiling LEDs.',
    description: 'Lower-body power bay engineered for high-load quadriceps, glute, and hamstring development.',
    altText: 'Hammer Strength plate-loaded leg machines in dark gym studio',
    category: 'Gym Equipment',
    usageSection: 'Gallery',
    tags: ['leg-day', 'hammer-strength', 'plate-loaded'],
    featured: false,
    isPublished: true,
    displayOrder: 11,
  },
  {
    src: path.join(USER_UPLOADED, 'media_1796214212057_439fed4f.jpg'),
    seoBase: 'aura-gym-smith-machine-training-hall',
    ext: '.jpg',
    target: 'gallery',
    cloudinaryFolder: 'auragym/gallery/equipment',
    galleryFolder: 'auragym/gallery/equipment',
    title: 'Smith Racks & Dual Cable Hall',
    caption: 'Guided Smith racks and multi-angle cable stations backed by full architectural wall mirrors.',
    description: 'Versatile multi-station strength bay supporting progressive chest, shoulder, and glute exercises.',
    altText: 'Black Smith machines with loaded weight plates and mirrored wall in Aura Gym',
    category: 'Gym Equipment',
    usageSection: 'Gallery',
    tags: ['smith-machine', 'cables', 'mirrors'],
    featured: false,
    isPublished: true,
    displayOrder: 12,
  },
  {
    src: path.join(USER_UPLOADED, 'media_1796214212069_935ef7ec.jpg'),
    seoBase: 'aura-gym-plate-loaded-press-equipment',
    ext: '.jpg',
    target: 'gallery',
    cloudinaryFolder: 'auragym/gallery/equipment',
    galleryFolder: 'auragym/gallery/equipment',
    title: 'Technogym Plate-Loaded Chest & Shoulder Line',
    caption: 'Dual Pure Strength converging chest and shoulder presses racked with calibrated plates.',
    description: 'Ergonomic independent-arm pressing stations promoting balanced upper-body strength development.',
    altText: 'Technogym Pure Strength plate-loaded press stations in gym strength zone',
    category: 'Gym Equipment',
    usageSection: 'Gallery',
    tags: ['technogym', 'chest-press', 'equipment'],
    featured: false,
    isPublished: true,
    displayOrder: 13,
  },
  // Existing workspace architectural assets
  {
    src: path.join(SRC_ASSETS, 'hero-gym.jpg'),
    seoBase: 'aura-gym-hero-strength-floor',
    ext: '.jpg',
    target: 'gallery',
    cloudinaryFolder: 'auragym/website/hero',
    galleryFolder: 'auragym/gallery/interior',
    title: 'Main Architectural Strength Floor',
    caption: 'Aura Gym flagship dark strength hall with heavy racks, benches, and matte dumbbells.',
    description: 'Flagship dark training floor combining competition rigs, free weights, and focused lighting.',
    altText: 'Aura Gym main dark architectural strength floor and rack bay',
    category: 'Gym Facilities',
    usageSection: 'Homepage Hero',
    tags: ['flagship', 'strength-floor', 'hero'],
    featured: true,
    isPublished: true,
    displayOrder: 14,
  },
  {
    src: path.join(SRC_ASSETS, 'facility-interior.jpg'),
    seoBase: 'aura-gym-interior-recovery-corridor',
    ext: '.jpg',
    target: 'gallery',
    cloudinaryFolder: 'auragym/website/facilities',
    galleryFolder: 'auragym/gallery/facilities',
    title: 'Training Floor & Recovery Amenities',
    caption: 'Modern facility corridor linking locker zones, mobility turf, and free-weight bays.',
    description: 'Clean member amenities, hygienic changing corridors, and seamless floor layout.',
    altText: 'Aura Gym interior corridor connecting training floor and member amenities',
    category: 'Gym Facilities',
    usageSection: 'Facilities',
    tags: ['facilities', 'amenities', 'recovery'],
    featured: false,
    isPublished: true,
    displayOrder: 15,
  },
  // Draft items held cleanly for Admin review (collage / branded retail gear)
  {
    src: path.join(USER_UPLOADED, 'media_1796214562638_f8ef5734.jpg'),
    seoBase: 'aura-gym-community-training-collage',
    ext: '.jpg',
    target: 'gallery',
    cloudinaryFolder: 'auragym/gallery/events',
    galleryFolder: 'auragym/gallery/events',
    title: 'Community Training Highlights Montage (Draft)',
    caption: 'Multi-frame montage of group workouts, barbell squats, and kettlebell sessions.',
    description: 'Draft montage held in Admin Panel for curation before public publishing.',
    altText: 'Collage of gym training highlights including group circuits and barbell workouts',
    category: 'Workout Sessions',
    usageSection: 'Gallery',
    tags: ['collage', 'community', 'draft'],
    featured: false,
    isPublished: false,
    displayOrder: 16,
  },
  {
    src: path.join(USER_UPLOADED, 'media_1796214212069_7f734d9f.webp'),
    seoBase: 'aura-gym-lifting-gear-accessories',
    ext: '.webp',
    target: 'gallery',
    cloudinaryFolder: 'auragym/gallery/equipment',
    galleryFolder: 'auragym/gallery/equipment',
    title: 'Strength Accessories Kit Overview (Draft)',
    caption: 'Lifting belt, knee sleeves, wrist wraps, straps, duffel bag, and shaker kit.',
    description: 'Draft accessory showcase containing external brand marks; held pending admin approval.',
    altText: 'Strength lifting belt, knee sleeves, wrist wraps, gym bag, and shaker bottle',
    category: 'Other',
    usageSection: 'Gallery',
    tags: ['accessories', 'lifting-belt', 'draft'],
    featured: false,
    isPublished: false,
    displayOrder: 17,
  },
];

const manifest = [];

for (const item of ASSETS) {
  const destDir = item.target === 'website' ? PUBLIC_WEBSITE : PUBLIC_GALLERY;
  const webpFilename = `${item.seoBase}.webp`;
  const thumbFilename = `${item.seoBase}-thumb.webp`;
  const fallbackExt = item.ext === '.webp' ? '.jpg' : item.ext;
  const fallbackFilename = `${item.seoBase}${fallbackExt}`;

  const webpPath = path.join(destDir, webpFilename);
  const thumbPath = path.join(destDir, thumbFilename);
  const fallbackPath = path.join(destDir, fallbackFilename);

  const srcStat = fs.statSync(item.src);
  const img = sharp(item.src).rotate();
  const meta = await img.metadata();
  const maxWidth = item.target === 'website' ? 1600 : 1400;
  const resizeWidth = meta.width && meta.width > maxWidth ? maxWidth : undefined;

  const primaryInfo = await img
    .clone()
    .resize(resizeWidth ? { width: resizeWidth, withoutEnlargement: true } : undefined)
    .webp({ quality: 84, effort: 5 })
    .toFile(webpPath);

  await img
    .clone()
    .resize({ width: 640, withoutEnlargement: true })
    .webp({ quality: 80, effort: 4 })
    .toFile(thumbPath);

  await img
    .clone()
    .resize(resizeWidth ? { width: resizeWidth, withoutEnlargement: true } : undefined)
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(fallbackPath);

  const webPrefix = item.target === 'website' ? '/images/website' : '/images/gallery';
  manifest.push({
    originalFilename: path.basename(item.src),
    sourcePath: item.src,
    seoFilename: webpFilename,
    fallbackFilename,
    thumbFilename,
    localUrl: `${webPrefix}/${webpFilename}`,
    localFallbackUrl: `${webPrefix}/${fallbackFilename}`,
    localThumbUrl: `${webPrefix}/${thumbFilename}`,
    localWebpAbsPath: webpPath,
    cloudinaryFolder: item.cloudinaryFolder,
    cloudinaryPublicId: `${item.galleryFolder}/${item.seoBase}`,
    originalSizeKB: Number((srcStat.size / 1024).toFixed(1)),
    optimizedWebpKB: Number((primaryInfo.size / 1024).toFixed(1)),
    width: primaryInfo.width,
    height: primaryInfo.height,
    title: item.title,
    caption: item.caption,
    description: item.description,
    altText: item.altText,
    category: item.category,
    usageSection: item.usageSection,
    tags: item.tags,
    featured: item.featured,
    isPublished: item.isPublished,
    displayOrder: item.displayOrder,
  });
}

fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
console.log(`Processed ${manifest.length} assets cleanly -> ${MANIFEST_PATH}`);
console.table(
  manifest.map((m) => ({
    orig: m.originalFilename.slice(0, 28),
    seo: m.seoFilename,
    dim: `${m.width}x${m.height}`,
    origKB: m.originalSizeKB,
    webpKB: m.optimizedWebpKB,
    pub: m.isPublished,
  }))
);
