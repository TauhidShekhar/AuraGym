import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import PublicLayout from '../../layouts/PublicLayout';
import SeoHead from '../../components/layout/SeoHead';
import Container from '../../components/layout/Container';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';

export default function NotFoundPage({
  eyebrow = '404 Error',
  title = 'Page Not Found',
  description = 'The page you are looking for does not exist or has been moved.',
}) {
  return (
    <PublicLayout>
      <SeoHead title={title} description={description} noIndex />
      <section className="py-20 bg-canvas">
        <Container size="sm">
          <Card padding="lg" className="text-center space-y-4">
            <span className="text-label-sm uppercase tracking-widest text-accent font-bold">{eyebrow}</span>
            <h1 className="font-display text-headline-lg text-text-primary">{title}</h1>
            <p className="text-body-md text-text-secondary max-w-md mx-auto">{description}</p>
            <div className="pt-3 flex justify-center gap-3">
              <Link to="/">
                <Button variant="primary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                  Back To Home
                </Button>
              </Link>
              <Link to="/plans">
                <Button variant="secondary">View Plans</Button>
              </Link>
            </div>
          </Card>
        </Container>
      </section>
    </PublicLayout>
  );
}
