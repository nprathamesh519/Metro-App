import { AlertTriangle, CreditCard, Volume2 } from 'lucide-react';
import { BrowserRouter, Navigate, Route as RouterRoute, Routes } from 'react-router-dom';
import { CapabilitiesProvider } from '@/context/CapabilitiesContext';
import { PreferencesProvider } from '@/context/PreferencesContext';
import { Layout } from '@/components/Layout';
import { UpcomingFeaturePage } from '@/components/UpcomingFeaturePage';
import { AboutPage } from '@/pages/AboutPage';
import { AssistantPage } from '@/pages/AssistantPage';
import { HomePage } from '@/pages/HomePage';
import { JourneyPlannerPage } from '@/pages/JourneyPlannerPage';
import { JourneyRecoveryPage } from '@/pages/JourneyRecoveryPage';
import { PreferencesPage } from '@/pages/PreferencesPage';
import { VisualNavigatorPage } from '@/pages/VisualNavigatorPage';

export function App() {
  return (
    <BrowserRouter>
      <PreferencesProvider>
        <CapabilitiesProvider>
          <Layout>
            <Routes>
              <RouterRoute path="/" element={<HomePage />} />
              <RouterRoute path="/journey-planner" element={<JourneyPlannerPage />} />
              <RouterRoute path="/visual-navigator" element={<VisualNavigatorPage />} />
              <RouterRoute
                path="/announcement-interpreter"
                element={
                  <UpcomingFeaturePage featureId="announcementInterpreter" icon={Volume2} />
                }
              />
              <RouterRoute path="/assistant" element={<AssistantPage />} />
              <RouterRoute path="/journey-recovery" element={<JourneyRecoveryPage />} />
              <RouterRoute
                path="/assistance-card"
                element={
                  <UpcomingFeaturePage featureId="smartAssistanceCard" icon={CreditCard} />
                }
              />
              <RouterRoute
                path="/report-issue"
                element={<UpcomingFeaturePage featureId="issueReporting" icon={AlertTriangle} />}
              />
              <RouterRoute path="/preferences" element={<PreferencesPage />} />
              <RouterRoute path="/about" element={<AboutPage />} />
              <RouterRoute path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </CapabilitiesProvider>
      </PreferencesProvider>
    </BrowserRouter>
  );
}
export default App;
