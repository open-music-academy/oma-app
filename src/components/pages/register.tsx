import React from 'react';
import SiteLogo from '../site-logo.tsx';
import PageTemplate from '../page-template.tsx';
import RegistrationForm from '../registration-form.tsx';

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
