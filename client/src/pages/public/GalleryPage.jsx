import { useMemo, useState } from 'react';
import { m } from 'framer-motion';
import { Expand, Image as ImageIcon } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import SeoHead from '../../components/layout/SeoHead';
import Container from '../../components/layout/Container';
import Badge from '../../components/common/Badge';
import Card from '../../components/common/Card';
import EmptyState from '../../components/common/EmptyState';
import ErrorState from '../../components/common/ErrorState';
import Lightbox from '../../components/common/Lightbox';
import Skeleton from '../../components/common/Skeleton';
import { ParallaxLayer, Tilt3DCard } from '../../components/motion/MotionPrimitives';
import { publicService } from '../../services/publicService';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useSettings } from '../../context/SettingsContext';
import { getOptimizedImageUrl } from '../../utils/cloudinaryUpload';
import { cn } from '../../utils/cn';

const CATEGORY_ORDER = [
  'Gym Interior',
  'Gym Equipment',
  'Strength Training',
  'Cardio Zone',
  'Personal Training',
  'Workout Sessions',
  'Group Training',
  'Gym Facilities',
  'Trainers',
  'Events & Activities',
  'Other',
];

const ASPECT_CYCLE = ['aspect-[4/3]', 'aspect-[16/10]', 'aspect-square', 'aspect-[5/4]'];

export default function GalleryPage() {
  const { syncVersion } = useSettings();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [lightboxIndex, setLightboxIndex] = useState(-1);

  const galleryQuery = useAsyncData(() => publicService.getGallery(), [], [syncVersion]);
  const publishedImages = useMemo(
    () => (Array.isArray(galleryQuery.data) ? galleryQuery.data.filter((item) => item.isPublished !== false) : []),
    [galleryQuery.data]
  );

  const categories = useMemo(() => {
    const present = new Set(publishedImages.map((item) => String(item.category || '').trim()).filter(Boolean));
    const ordered = CATEGORY_ORDER.filter((cat) => present.has(cat));
    Array.from(present).forEach((cat) => {
      if (!ordered.includes(cat)) ordered.push(cat);
    });
    return ordered.length > 0 ? ['All', ...ordered] : [];
  }, [publishedImages]);

  const filteredImages = useMemo(
    () =>
      selectedCategory === 'All'
        ? publishedImages
        : publishedImages.filter((item) => (item.category || 'Gym Facilities') === selectedCategory),
    [publishedImages, selectedCategory]
  );

  const heroImageUrl = useMemo(() => {
    const lead = publishedImages.find((img) => img.featured && img.category === 'Gym Interior') || publishedImages[0];
    return getOptimizedImageUrl(lead?.imageUrl || '/images/website/aura-gym-luxury-strength-studio-interior.webp');
  }, [publishedImages]);

  return (
    <PublicLayout>
      <SeoHead
        title="Inside Aura Gym — Facility, Equipment & Training Gallery"
        description="Explore our fitness environment, calibrated equipment, strength zones, cardio decks, and coaching spaces at Aura Gym."
        path="/gallery"
      />

      {/* Cinematic Gallery Hero */}
      <section className="relative py-16 md:py-24 bg-surface-lowest border-b border-border-divider overflow-hidden">
        <ParallaxLayer speed={0.12} maxOffset={36} className="absolute inset-0">
          <img
            src={heroImageUrl}
            alt="Inside Aura Gym training floor and equipment zones"
            className="h-full w-full object-cover object-center opacity-35"
          />
        </ParallaxLayer>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface-lowest via-surface-lowest/75 to-canvas/60" />
        <div className="pointer-events-none absolute inset-0 bg-radial-crimson" />

        <Container className="relative z-10">
          <div className="max-w-3xl">
            <Badge variant="accent" dot className="mb-4">
              Gym Interior &amp; Equipment
            </Badge>
            <h1 className="font-display text-3xl xs:text-display-sm md:text-display-xl font-extrabold uppercase text-text-primary tracking-tight break-words">
              INSIDE AURA GYM
            </h1>
            <p className="mt-4 text-body-lg md:text-xl text-text-secondary max-w-2xl leading-relaxed">
              Explore our fitness environment, equipment, training spaces and the energy of Aura Gym.
            </p>
          </div>
        </Container>
      </section>

      {/* Gallery Bento/Masonry Grid + Lightbox */}
      <section className="py-14 md:py-20 bg-canvas">
        <Container className="space-y-8">
          {categories.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              {categories.map((category) => {
                const active = selectedCategory === category;
                const count =
                  category === 'All'
                    ? publishedImages.length
                    : publishedImages.filter((item) => (item.category || 'Gym Facilities') === category).length;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(category);
                      setLightboxIndex(-1);
                    }}
                    className={cn(
                      'relative min-h-[40px] rounded-lg px-3.5 py-2 text-caption font-semibold border transition-colors',
                      active
                        ? 'text-canvas border-white'
                        : 'bg-surface-card text-text-secondary border-border-subtle hover:bg-surface-elevated hover:text-text-primary'
                    )}
                  >
                    {active && (
                      <m.span
                        layoutId="gallery-cat-pill"
                        className="absolute inset-0 rounded-lg bg-white -z-0"
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10">
                      {category} <span className="opacity-70 tabular-nums">({count})</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {galleryQuery.loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <Card key={idx} padding="none" className="overflow-hidden">
                  <Skeleton className="aspect-[16/10] w-full rounded-none" />
                  <div className="p-4 space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                </Card>
              ))}
            </div>
          ) : galleryQuery.error ? (
            <ErrorState
              title="Unable to Load Gallery"
              message={galleryQuery.error}
              onRetry={galleryQuery.reload}
            />
          ) : filteredImages.length === 0 ? (
            <EmptyState
              icon={<ImageIcon className="h-7 w-7 text-text-muted" />}
              title={publishedImages.length === 0 ? 'No Gallery Images Published Yet' : 'No Photos In This Category'}
              description={
                publishedImages.length === 0
                  ? 'Real facility and equipment photography published by the Aura Gym administrator will appear here.'
                  : 'Try selecting another category filter or view all photos.'
              }
              actionLabel={selectedCategory !== 'All' ? 'Show All Photos' : undefined}
              onAction={selectedCategory !== 'All' ? () => setSelectedCategory('All') : undefined}
            />
          ) : (
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
              {filteredImages.map((item, idx) => {
                const aspectCls = ASPECT_CYCLE[idx % ASPECT_CYCLE.length];
                const previewSrc = getOptimizedImageUrl(item.thumbnailUrl || item.imageUrl);
                return (
                  <Tilt3DCard key={item._id || item.id || idx} maxTilt={3.5} scale={1.01} className="break-inside-avoid rounded-xl">
                    <Card padding="none" hover className="overflow-hidden group flex flex-col">
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(idx)}
                        className="w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        aria-label={`Open full preview of ${item.title || item.caption}`}
                      >
                        <div className={cn('relative overflow-hidden bg-surface-elevated', aspectCls)}>
                          <img
                            src={previewSrc}
                            alt={item.altText || item.caption}
                            width={item.width || undefined}
                            height={item.height || undefined}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-slow group-hover:scale-105"
                          />
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 opacity-75 group-hover:opacity-95 transition-opacity" />
                          <span className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-lg bg-black/60 border border-white/15 text-white opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                            <Expand className="h-4 w-4" />
                          </span>
                        </div>
                        <div className="p-4 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.category && <Badge variant="neutral">{item.category}</Badge>}
                            {item.featured && <Badge variant="accent">Featured</Badge>}
                          </div>
                          {item.title && (
                            <h2 className="font-display text-title-md text-text-primary">{item.title}</h2>
                          )}
                          <p className="text-body-md text-text-secondary leading-snug">{item.caption}</p>
                        </div>
                      </button>
                    </Card>
                  </Tilt3DCard>
                );
              })}
            </div>
          )}
        </Container>
      </section>

      <Lightbox
        items={filteredImages}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(-1)}
        onNavigate={setLightboxIndex}
      />
    </PublicLayout>
  );
}
