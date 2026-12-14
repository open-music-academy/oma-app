import React from 'react';
import SiteLogo from '../site-logo.jsx';
import PageTemplate from '../page-template.jsx';
import RegistrationForm from '../registration-form.jsx';

function Register() {
  return (
    <PageTemplate fullScreen>
      <div className="RegisterPage">
        <div className="RegisterPage-title">
          <SiteLogo readonly />
        </div>
        <div className="RegisterPage-form">
          <RegistrationForm />
        </div>
      </div>
    </PageTemplate>
  );
}

export default Register;
