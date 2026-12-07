import { BrowserRouter, Navigate, Route as RouterRoute, Routes } from 'react-router-dom';
import { CapabilitiesProvider } from '@/context/CapabilitiesContext';
import { PreferencesProvider } from '@/context/PreferencesContext';
import { Layout } from '@/components/Layout';
import { AboutPage } from '@/pages/AboutPage';
import { AnnouncementInterpreterPage } from '@/pages/AnnouncementInterpreterPage';
import { AssistanceCardPage } from '@/pages/AssistanceCardPage';
import { AssistantPage } from '@/pages/AssistantPage';
import { EmergencyAssistancePage } from '@/pages/EmergencyAssistancePage';
import { HomePage } from '@/pages/HomePage';
import { IndoorNavigationPage } from '@/pages/IndoorNavigationPage';
import { IssueReportPage } from '@/pages/IssueReportPage';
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
              <RouterRoute path="/indoor-navigation" element={<IndoorNavigationPage />} />
              <RouterRoute path="/visual-navigator" element={<VisualNavigatorPage />} />
              <RouterRoute
                path="/announcement-interpreter"
                element={<AnnouncementInterpreterPage />}
              />
              <RouterRoute path="/assistant" element={<AssistantPage />} />
              <RouterRoute path="/journey-recovery" element={<JourneyRecoveryPage />} />
              <RouterRoute path="/assistance-card" element={<AssistanceCardPage />} />
              <RouterRoute path="/report-issue" element={<IssueReportPage />} />
              <RouterRoute path="/emergency-assistance" element={<EmergencyAssistancePage />} />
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
