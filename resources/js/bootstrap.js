import axios from 'axios';
import { syncCsrfToken } from './Utils/csrf';

window.axios = axios;

window.axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';
window.axios.defaults.withCredentials = true;
window.axios.defaults.xsrfCookieName = 'XSRF-TOKEN';
window.axios.defaults.xsrfHeaderName = 'X-XSRF-TOKEN';

const token = document.head.querySelector('meta[name="csrf-token"]');
if (token?.content) {
    syncCsrfToken(token.content);
}
