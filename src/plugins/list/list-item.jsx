import PropTypes from 'prop-types';
import React, { useState } from 'react';
import ClientConfig from '../../bootstrap/client-config.js';
import { getAccessibleUrl } from '../../utils/source-utils.js';
import Markdown from '../../components/markdown.jsx';
import { useService } from '../../components/container-context.js';

function ListItem({ itemArray, isCC0Music, customLabels, firstTrackDataIndex = -1, archivedByBSB, index }) {
  const audioTemplate = isCC0Music ? ['', '', ''] : ['', ''];

  const [isClicked, setIsClicked] = useState(false);

  const clientConfig = useService(ClientConfig);

  const renderTracks = () => {
    if (!firstTrackDataIndex || firstTrackDataIndex === -1) {
      return null;
    }

    if (itemArray[firstTrackDataIndex] === '') {
      return null;
    }

    const tracksArray = [];

    if (isCC0Music) {
      for (let i = firstTrackDataIndex; i < itemArray.length; i += audioTemplate.length) {
        if (itemArray[i + 2] && itemArray[i + 2] !== '') {
          const accessibleUrl = itemArray[i + 2]?.startsWith('http')
            ? itemArray[i + 2]
            : getAccessibleUrl({ url: itemArray[i + 2], cdnRootUrl: clientConfig.cdnRootUrl });

          tracksArray.push(
            <div
              key={Math.random()}
              style={{
                marginBottom: '1rem',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                width: 'fit-content'
              }}
            >
              <div style={{ fontWeight: 'bold' }}>{itemArray[i]}</div>
              <audio style={{ height: '40px' }} preload="none" controls src={accessibleUrl} />
              {itemArray[i + 1] !== '' ? (
                <div>
                  {`${archivedByBSB}: `}
                  <a href={itemArray[i + 1]}>Link</a>
                </div>
              ) : null}
            </div>
          );
        }
      }
    } else {
      for (let i = firstTrackDataIndex; i < itemArray.length; i += audioTemplate.length) {
        const accessibleUrl = itemArray[i + 1].startsWith('http')
          ? itemArray[i + 1]
          : getAccessibleUrl({ url: itemArray[i + 1], cdnRootUrl: clientConfig.cdnRootUrl });

        tracksArray.push(
          <div
            key={Math.random()}
            style={{
              marginBottom: '1rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              width: 'fit-content'
            }}
          >
            <div style={{ fontWeight: 'bold' }}>{itemArray[i]}</div>
            <audio style={{ height: '40px' }} preload="none" controls src={accessibleUrl} />
          </div>
        );
      }
    }

    return <div className="List-Track flex flex-col items-center gap-[0.8rem] pl-10">{tracksArray}</div>;
  };

  const renderInfos = () => (
    <div className="List-listItemInfos [border-bottom:1px_solid_hsl(0,0%,75%)]">
      <ul style={{ listStyle: 'none' }}>
        {customLabels
          .filter(
            label => !label.includes('track-title-') && !label.includes('track-url-') && !label.includes('bsb-url-')
          )
          .map((label, i) =>
            i > 0 && itemArray[i] !== '' ? (
              // ? <li key={`${label}-${i}`}><span style={{ fontWeight: 'bold' }}>{`${label}: `}</span>{itemArray[i]}</li>
              // : null)}
              <li key={`${label}-${i}`}>
                <span style={{ fontWeight: 'bold' }}>{`${label}: `}</span>
                <Markdown inline>{itemArray[i]}</Markdown>
              </li>
            ) : null
          )}
      </ul>
      {renderTracks()}
    </div>
  );

  return (
    <React.Fragment>
      <div
        className="List-listItem rounded-[5px] px-4 py-[2px] font-bold hovered:cursor-pointer hovered:bg-[#f2f2f2]"
        style={{ backgroundColor: isClicked ? 'hsl(0, 0%, 94%)' : 'white' }}
        onClick={() => setIsClicked(!isClicked)}
      >
        {isClicked ? `${itemArray[0]} (${index + 1})` : `${itemArray[0]}`}
      </div>

      {isClicked ? renderInfos() : null}
    </React.Fragment>
  );
}

export default ListItem;

ListItem.propTypes = {
  archivedByBSB: PropTypes.string.isRequired,
  index: PropTypes.number.isRequired,
  itemArray: PropTypes.array.isRequired,
  isCC0Music: PropTypes.bool.isRequired,
  customLabels: PropTypes.array.isRequired,
  firstTrackDataIndex: PropTypes.number
};
