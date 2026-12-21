import React from 'react';
import SiteLogo from '../site-logo.jsx';
import PageTemplate from '../page-template.jsx';
import RegistrationForm from '../registration-form.jsx';

function Register() {
  return (
    <PageTemplate fullScreen>
      <div className="RegisterPage">
        <div className="mb-8 text-center">
          <SiteLogo readonly />
        </div>
        <div className="mx-auto my-0 max-w-[360px]">
          <RegistrationForm />
        </div>
      </div>
    </PageTemplate>
  );
}

export default Register;
