import { BrowserRouter } from 'react-router-dom';
import { LazyMotion, MotionConfig } from 'framer-motion';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { SettingsProvider } from './context/SettingsContext';
import AppRoutes from './routes/AppRoutes';

const loadDomAnimation = () => import('framer-motion').then((mod) => mod.domAnimation);

export default function App() {
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <LazyMotion features={loadDomAnimation} strict>
          <ToastProvider>
            <AuthProvider>
              <SettingsProvider>
                <AppRoutes />
              </SettingsProvider>
            </AuthProvider>
          </ToastProvider>
        </LazyMotion>
      </MotionConfig>
    </BrowserRouter>
  );
}
