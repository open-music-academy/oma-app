// Lets antd render outside the React tree with React 19 (its static methods and its click effect); must run first.
// The application no longer uses them since Phase 5, step 8; the patch goes with antd (step 14).
import '@ant-design/v5-patch-for-react-19';
import { hydrateApp } from './bootstrap/client-bootstrapper.js';

hydrateApp();
