import packageInfo from '../../package.json';
import { DattaConfig } from '../app/app-config';

export const environment = {
  appVersion: packageInfo.version,
  production: true,
  apiBaseUrl: DattaConfig.apiUrl,
  firebaseConfig : {
    apiKey: "AIzaSyBEdkY4LSw6-EVJMt1CRXy6q3aHmCotlTE",
    authDomain: "cprofit-cd366.firebaseapp.com",
    projectId: "cprofit-cd366",
    storageBucket: "cprofit-cd366.appspot.com",
    messagingSenderId: "169618215088",
    appId: "1:169618215088:web:bb705d77481380a02d6b75",
    measurementId: "G-569B56GP0R"
  },
  vapidKey:'BDoq3c1mKLxw_z8dJhp1t5JWbB8thFPbRbCqDIu9YVb7pJyAk-XuXDl6l_VyeY3aJk5YxULujIwc6n1bkHib8MA'
};
