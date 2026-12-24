// White theme for AdminLogin. Added after the main styles, so these rules win.
export const lightStyles = `
  .adm-login-card {
    background: #fff;
    border-color: #E9DDF8;
    box-shadow: 0 20px 50px rgba(91, 33, 140, 0.12);
    color-scheme: light;
  }
  .adm-login-subtitle { color: #756689; }
  .adm-login-heading { color: #1A0A2E; }
  .adm-login-label { color: #4B3D5C; font-weight: 600; }

  .adm-login-input {
    background: #FAF8FF;
    border-color: #DDD0EE;
    color: #1A0A2E;
  }
  .adm-login-input:focus {
    background: #fff;
    border-color: #AA45F5;
    box-shadow: 0 0 0 3px rgba(170, 69, 245, 0.15);
  }
  .adm-login-input::placeholder { color: #9A8FAA; }

  /* browser autofill */
  .adm-login-input:-webkit-autofill {
    -webkit-text-fill-color: #1A0A2E;
    -webkit-box-shadow: 0 0 0 40px #FAF8FF inset;
  }

  .adm-login-toggle-pw { color: #756689; }
  .adm-login-remember input[type="checkbox"] {
    background: #fff;
    border-color: #BFA6DD;
  }
  .adm-login-remember input[type="checkbox"]:checked {
    background: #AA45F5;
    border-color: #AA45F5;
  }
  .adm-login-remember-text { color: #4B3D5C; }

  .adm-login-error {
    background: #FEF2F2;
    border-color: #FECACA;
    color: #B91C1C;
  }
  .adm-login-footer { color: #8B8298; }
`;
