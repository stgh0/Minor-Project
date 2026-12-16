import { GuidedForecastPage, ResultsPage, UploadPage } from './pages/GuidedForecast';
import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { legacyWorkspaceRoutes } from './lib/workspaceNavigation';
import { SiteShell } from './components/SiteShell';
import { AboutPage, ArticlePage, HomePage, NotFoundPage, PlatformPage, PrivacyPage, ResourcesPage, SolutionPage } from './pages/PublicPages';
import { DatasetsPage, HistoryPage, WorkspaceLayout } from './pages/Workspace';

export default function App(){const location=useLocation();useEffect(()=>{const name=location.pathname==='/'?'Sales forecasting, connected':location.pathname.split('/').filter(Boolean).map(word=>word.replaceAll('-',' ')).join(' · ');document.title=`SalesVision — ${name}`;},[location.pathname]);return <MotionConfig reducedMotion="user"><Routes><Route element={<SiteShell/>}><Route index element={<HomePage/>}/><Route path="platform" element={<PlatformPage/>}/><Route path="solutions/:slug" element={<SolutionPage/>}/><Route path="resources" element={<ResourcesPage/>}/><Route path="resources/:slug" element={<ArticlePage/>}/><Route path="about" element={<AboutPage/>}/><Route path="privacy" element={<PrivacyPage/>}/><Route path="*" element={<NotFoundPage/>}/></Route><Route path="workspace" element={<WorkspaceLayout/>}><Route index element={<UploadPage/>}/><Route path="data" element={<DatasetsPage/>}/><Route path="forecast" element={<GuidedForecastPage/>}/><Route path="results" element={<ResultsPage/>}/>{legacyWorkspaceRoutes.map(route=><Route key={route.path} path={route.path} element={<Navigate replace to={route.to}/>}/>)}<Route path="history" element={<HistoryPage/>}/><Route path="*" element={<NotFoundPage/>}/></Route></Routes></MotionConfig>;}
