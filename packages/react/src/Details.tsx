import { reportBrokenImage } from 'kanoza-orgchart-core';
import type { DetailBody, DetailsView, OrgChartController, OrgNode } from 'kanoza-orgchart-core';
import { useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';

interface AvatarProps {
  readonly photo: string;
  readonly initials: string;
  readonly controller: OrgChartController;
}

export function Avatar({ photo, initials, controller }: AvatarProps) {
  const image = useRef<HTMLImageElement>(null);

  // A server-rendered image can fail before React listens.
  useLayoutEffect(() => {
    if (image.current) reportBrokenImage(image.current, () => controller.reportPhotoError(photo));
  }, [controller, photo]);

  return (
    <span className="kanoza-avatar" aria-hidden="true">
      {photo ? (
        <img
          ref={image}
          className="kanoza-avatar-image"
          src={photo}
          alt=""
          onError={() => controller.reportPhotoError(photo)}
        />
      ) : (
        initials
      )}
    </span>
  );
}

interface DetailsProps {
  readonly details: DetailsView;
  readonly controller: OrgChartController;
  readonly renderDetail: ((person: OrgNode) => ReactNode) | undefined;
}

function Body({ body, person, renderDetail }: { body: DetailBody; person: OrgNode } & Pick<DetailsProps, 'renderDetail'>) {
  const className = 'kanoza-details-body';
  const testId = 'kanoza-details-body';
  // The core escapes the values in a template.
  if (body.kind === 'template') {
    return <div className={className} data-testid={testId} dangerouslySetInnerHTML={{ __html: body.html }} />;
  }
  return (
    <div className={className} data-testid={testId}>
      {body.kind === 'native' ? (
        renderDetail?.(person)
      ) : (
        <dl className="kanoza-details-list">
          {body.fields.map(({ key, label, text, href }) => (
            <div key={key} className="kanoza-details-row" data-testid={`kanoza-field-${key}`}>
              <dt className="kanoza-details-label">{label}</dt>
              <dd className="kanoza-details-value">
                {href ? (
                  <a className="kanoza-details-link" href={href}>
                    {text}
                  </a>
                ) : (
                  text
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

/** The inside of the panel, popover or card. */
function Content({ details, controller, renderDetail }: DetailsProps) {
  const isInline = details.mode === 'inline';
  return (
    <>
      <div className="kanoza-details-header">
        {!isInline && <Avatar photo={details.photo} initials={details.initials} controller={controller} />}
        <div className="kanoza-details-heading">
          {!isInline && (
            <>
              <strong>{details.heading}</strong>
              <div className="kanoza-details-label">{details.subtitle}</div>
            </>
          )}
        </div>
        <button
          type="button"
          className="kanoza-button kanoza-details-close"
          data-testid="kanoza-details-close"
          aria-label="Close details"
          onClick={() => controller.closeDetails()}
        >
          ×
        </button>
      </div>
      <Body body={details.body} person={details.person} renderDetail={renderDetail} />
    </>
  );
}

const CONTAINERS = { panel: 'kanoza-panel', popover: 'kanoza-popover', inline: 'kanoza-details-inline' } as const;

export function Details(props: DetailsProps) {
  const { mode, position, heading } = props.details;
  const { controller } = props;
  const element = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const container = element.current!;
    // Inline details are part of the card, which reports its own size.
    if (mode === 'inline') return;
    const observer = new ResizeObserver(() =>
      controller.reportDetailsSize(container.offsetWidth, container.offsetHeight),
    );
    observer.observe(container, { box: 'border-box' });
    return () => observer.disconnect();
  }, [controller, mode]);

  return (
    <div
      ref={element}
      className={CONTAINERS[mode]}
      style={position ?? undefined}
      role="region"
      aria-label={`Details of ${heading}`}
      data-testid="kanoza-details"
      data-detail-mode={mode}
    >
      <Content {...props} />
    </div>
  );
}
