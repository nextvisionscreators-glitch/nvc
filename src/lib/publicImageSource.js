// Bundled copies of the public stock images used in the seed content.
const bundledPhotos = new Set([
  "photo-1432888498266-38ffec3eaf0a",
  "photo-1460925895917-afdab827c52f",
  "photo-1492619375914-88005aa9e8fb",
  "photo-1492684223066-81342ee5ff30",
  "photo-1506784365847-bbad939e9335",
  "photo-1516450360452-9312f5e86fc7",
  "photo-1521572267360-ee0c2909d518",
  "photo-1522071820081-009f0129c71c",
  "photo-1522202176988-66273c2fd55f",
  "photo-1533750349088-cd871a92f312",
  "photo-1544716278-ca5e3f4abd8c",
  "photo-1544816155-12df9643f363",
  "photo-1549465220-1a8b9238cd48",
  "photo-1551288049-bebda4e38f71",
  "photo-1553062407-98eeb64c6a62",
  "photo-1556742049-0cfed4f6a45d",
  "photo-1556821840-3a63f95609a7",
  "photo-1556905055-8f358a7a47b2",
  "photo-1561070791-2526d30994b5",
  "photo-1574717024653-61fd2cf4d44d",
  "photo-1577937927133-66ef06acdf18",
  "photo-1583485088034-697b5bc54ccd",
  "photo-1583743814966-8936f5b7be1a",
  "photo-1588850561407-ed78c282e89b",
  "photo-1593642632559-0c6d3fc62b89",
  "photo-1602143407151-7111542de6e8",
  "photo-1611162616305-c69b3fa7fbe0",
  "photo-1611162617213-7d7a39e9b1d7",
  "photo-1611162617474-5b21e879e113",
  "photo-1616440347437-b1c73416efc2",
  "photo-1626785774573-4b799315345d"
]);
const missingProductPhotos = new Set([
  'photo-1585336261026-621e25d4826b',
  'photo-1625910513413-7fc43a3d54ef',
]);

const missingTestimonialPhotos = new Set(['/images/testimonial-rocio.jpg', '/images/testimonial-usman.jpg']);

export function publicImageSource(source) {
  if (missingTestimonialPhotos.has(source)) return undefined;
  if (typeof source === 'string' && source.startsWith('https://imageio.forbes.com/specials-images/imageserve/648785bcbaf2e13bf58d81e4/0x0.jpg?')) {
    return '/images/stock/brand-story-video.jpg';
  }
  const photo = typeof source === 'string' &&
    /^https:\/\/images\.unsplash\.com\/(photo-[0-9]+-[a-z0-9]+)(?:[?#]|$)/i.exec(source)?.[1];

  if (missingProductPhotos.has(photo)) return undefined;
  if (photo === 'photo-1556742049-0a67e557224f') {
    return '/images/stock/photo-1556742049-0cfed4f6a45d.jpg';
  }
  return bundledPhotos.has(photo) ? `/images/stock/${photo}.jpg` : source;
}
