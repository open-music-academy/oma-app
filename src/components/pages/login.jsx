import React from 'react';
import PropTypes from 'prop-types';
import SiteLogo from '../site-logo.jsx';
import LoginForm from '../login-form.jsx';
import routes from '../../utils/routes.js';
import PageTemplate from '../page-template.jsx';
import { useRequest } from '../request-context.js';
import { samlIdentityProviderClientShape } from '../../ui/default-prop-types.js';

function Login({ initialState }) {
  const request = useRequest();

  const handleLoginSucceeded = () => {
    window.location = request.query.redirect || routes.getDefaultLoginRedirectUrl();
  };

  return (
    <PageTemplate fullScreen>
      <div className="LoginPage">
        <div className="mb-8 text-center">
          <SiteLogo readonly />
        </div>
        <div className="mx-auto my-0 max-w-[360px] pb-[120px]">
          <LoginForm
            name="login-page-login-form"
            redirect={request.query.redirect}
            onLoginSucceeded={handleLoginSucceeded}
            showInPanel
            showPasswordReset
            showRegistration
            showLoginButtons
            samlIdentityProviders={initialState.samlIdentityProviders}
          />
        </div>
      </div>
    </PageTemplate>
  );
}

Login.propTypes = {
  initialState: PropTypes.shape({
    samlIdentityProviders: PropTypes.arrayOf(samlIdentityProviderClientShape).isRequired
  }).isRequired
};

export default Login;
