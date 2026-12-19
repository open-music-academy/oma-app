// Lets antd's static methods (message, Modal.confirm, notification) render with React 19; must run before them.
import '@ant-design/v5-patch-for-react-19';
import { hydrateApp } from './bootstrap/client-bootstrapper.js';

hydrateApp();
