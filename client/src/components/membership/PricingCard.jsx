import Badge from '../common/Badge';
import Button from '../common/Button';
import Card from '../common/Card';
import PlanFeatureList from './PlanFeatureList';
import { Tilt3DCard } from '../motion/MotionPrimitives';
import { cn } from '../../utils/cn';

export default function PricingCard({
  tierLabel = '',
  name,
  description = '',
  price,
  currencySymbol = '₹',
  billingPeriodLabel = '/ month',
  originalPrice = null,
  discountLabel = '',
  isPopular = false,
  benefits = [],
  ctaText = 'Select Plan',
  footnote = '',
  onSelect = null,
  disabled = false,
  className = '',
}) {
  const formattedPrice = typeof price === 'number' ? price.toLocaleString('en-IN') : price;
  const formattedOriginal =
    originalPrice && typeof originalPrice === 'number' ? originalPrice.toLocaleString('en-IN') : originalPrice;

  return (
    <Tilt3DCard
      maxTilt={isPopular ? 6 : 4.5}
      scale={1.018}
      glowColor={isPopular ? 'rgba(229, 57, 53, 0.22)' : 'rgba(255, 255, 255, 0.08)'}
      className={cn('h-full rounded-xl', className)}
    >
      <Card
        variant={isPopular ? 'highlighted' : 'default'}
        padding="lg"
        className={cn(
          'flex flex-col h-full transition-colors duration-base',
          isPopular ? 'shadow-card-3d' : 'hover:border-white/20 hover:bg-surface-elevated/90'
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <span className="text-label-sm uppercase tracking-widest text-text-secondary font-bold">
            {tierLabel || 'Membership Tier'}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {discountLabel && <Badge variant="accent">{discountLabel}</Badge>}
            {isPopular && <Badge variant="solidAccent">Most Popular</Badge>}
          </div>
        </div>

        <h3 className="font-display text-headline-md text-text-primary uppercase tracking-tight">{name}</h3>
        {description && <p className="mt-1.5 text-body-md text-text-secondary">{description}</p>}

        <div className="my-6 pb-6 border-b border-border-divider">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span className="font-display text-4xl sm:text-5xl font-extrabold text-text-primary tabular-nums tracking-tight">
              {currencySymbol}
              {formattedPrice}
            </span>
            <span className="text-body-md text-text-secondary">{billingPeriodLabel}</span>
            {formattedOriginal && (
              <span className="text-body-md text-text-muted line-through tabular-nums">
                {currencySymbol}
                {formattedOriginal}
              </span>
            )}
          </div>
        </div>

        <div className="flex-1">
          <p className="mb-3 text-label-sm uppercase tracking-widest text-text-muted font-bold">Included Benefits</p>
          <PlanFeatureList features={benefits} />
        </div>

        <div className="mt-8 pt-2">
          <Button
            variant={isPopular ? 'primary' : 'secondary'}
            fullWidth
            disabled={disabled}
            onClick={onSelect}
          >
            {ctaText}
          </Button>
          {footnote && <p className="mt-2.5 text-center text-caption text-text-muted">{footnote}</p>}
        </div>
      </Card>
    </Tilt3DCard>
  );
}
