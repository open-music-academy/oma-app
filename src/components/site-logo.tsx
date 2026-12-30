import React from 'react';
import classNames from 'classnames';

type SiteLogoProps = {
  inverted?: boolean;
};

function SiteLogo({ inverted = false }: SiteLogoProps) {
  return (
    <div
      className={classNames(
        'SiteLogo mx-0 my-3 text-center text-[34px] leading-[42.5px] font-black',
        inverted ? 'text-white' : 'text-primary'
      )}
    >
      Open Music Academy
    </div>
  );
}

export default SiteLogo;
