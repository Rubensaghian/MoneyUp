import React from 'react';
import { LinkProvider } from '@astryxdesign/core/Link';

import { Theme } from '@astryxdesign/core/theme';
import {BrowserRouter, Routes, Route} from 'react-router-dom';
import { themes, defaultThemeSlug } from './astryx-themes';
import { useThemeMode } from './themeMode';
import AuthProvider from './auth/AuthProvider';
import RequireAuth from './auth/RequireAuth';
import RouterLink from './components/RouterLink';
import Navigation from './components/Navigation';
import AccountsPage from './pages/AccountsPage';
import BudgetPage from './pages/BudgetPage';
import CashFlowPage from './pages/CashFlowPage';
import Home from './pages/Home';
import LegalFooter from './components/LegalFooter';
import PrivacyPage from './pages/PrivacyPage';
import TermsPage from './pages/TermsPage';
import ProfilePage from './pages/ProfilePage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import SettingsPage from './pages/SettingsPage';
import TransactionsPage from './pages/TransactionsPage';
import SignUp from "./pages/SignUp.tsx";
import Login from "./pages/Login.tsx";

const App: React.FC = () => {
    return (
    <Theme theme={themes[defaultThemeSlug]} mode={useThemeMode()}>
    <BrowserRouter>
      <AuthProvider>
        <LinkProvider component={RouterLink}>
        <Navigation />
        <Routes>
            <Route element={<RequireAuth />}>
                <Route path="/accounts" element={<AccountsPage />} />
                <Route path="/budget" element={<BudgetPage />} />
                <Route path="/cashflow" element={<CashFlowPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/transactions" element={<TransactionsPage />} />
            </Route>
            <Route path="/" element={<Home />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/login" element={<Login />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Routes>
        <LegalFooter />
        </LinkProvider>
      </AuthProvider>
    </BrowserRouter>
    </Theme>
    )
}

export default App;
