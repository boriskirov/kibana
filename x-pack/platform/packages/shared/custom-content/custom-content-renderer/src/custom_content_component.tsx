/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import { EuiProgress, useEuiTheme } from '@elastic/eui';
import { KbnDangerCallout } from '@kbn/ui-callout';
import { css } from '@emotion/react';
import { i18n } from '@kbn/i18n';
import type { AggregateQuery, Filter, Query, TimeRange, ProjectRouting } from '@kbn/es-query';
import type { ESQLControlVariable } from '@kbn/esql-types';
import React, { useEffect, useMemo, useState } from 'react';
import type { RequestAdapter } from '@kbn/inspector-plugin/common';
import { useCustomContentHtml } from './use_custom_content_html';
import { CustomContentEmptyPrompt } from './custom_content_empty_prompt';
import { CustomContentGeneratingPrompt } from './custom_content_generating_prompt';
import { useLoader } from './loaders/use_loader';
import type { CustomContentRendererServices } from './types';
import { CUSTOM_CONTENT_IFRAME_SANDBOX } from './constants';

export interface CustomContentComponentProps {
  services: CustomContentRendererServices;
  embeddableId: string;
  esqlQuery: string | undefined;
  timeRange: TimeRange | undefined;
  generationVersion: number;
  savedTemplate: string | undefined;
  isApproximate: boolean;
  projectRouting: ProjectRouting | undefined;
  query: Query | AggregateQuery | undefined;
  filters: Filter[] | undefined;
  esqlVariables: ESQLControlVariable[] | undefined;
  previewHtml: string | null;
  /** Whether the host can hand an empty panel over to the agent. Drives the empty prompt's copy. */
  isAiAvailable?: boolean;
  /** True while the agent is generating or updating this panel, to show a generating state. */
  isGenerating?: boolean;
  /** False in a read-only view such as a dashboard preview, where nothing may navigate away. */
  isInteractive?: boolean;
  /** Floor for the panel height. Only lower it in a host that gives the panel a definite height. */
  minHeight?: number;
  /** Records the panel's ES|QL request so the host can offer Inspect. */
  requestAdapter?: RequestAdapter;
  onLoadingChange: (isLoading: boolean) => void;
  setApproximationApplied?: (approximationApplied: boolean | undefined) => void;
  onGenerateWithChat?: () => void;
}

const DEFAULT_MIN_HEIGHT = 200;

const iframeContainerCss = (minHeight: number) =>
  css({
    position: 'relative',
    flex: '1 1 0%',
    minHeight,
  });

const iframeCss = css({
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  border: 'none',
  background: 'transparent',
});

const IFRAME_TITLE = i18n.translate('xpack.customContent.iframeTitle', {
  defaultMessage: 'Custom panel',
});

export const CustomContentComponent = ({
  services,
  embeddableId,
  esqlQuery,
  timeRange,
  generationVersion,
  savedTemplate,
  isApproximate,
  projectRouting,
  query,
  filters,
  esqlVariables,
  previewHtml,
  isAiAvailable = false,
  isGenerating = false,
  isInteractive = true,
  minHeight = DEFAULT_MIN_HEIGHT,
  requestAdapter,
  onLoadingChange,
  setApproximationApplied,
  onGenerateWithChat,
}: CustomContentComponentProps) => {
  const { euiTheme, colorMode } = useEuiTheme();
  const panelLoader = useLoader('customPanel');
  const { html, isLoading, error, noContent } = useCustomContentHtml({
    services,
    embeddableId,
    esqlQuery,
    timeRange,
    generationVersion,
    savedTemplate,
    colorMode,
    euiTheme,
    isApproximate,
    projectRouting,
    query,
    filters,
    esqlVariables,
    isInteractive,
    requestAdapter,
    setApproximationApplied,
  });

  useEffect(() => onLoadingChange(isLoading), [isLoading, onLoadingChange]);

  // Keep the overlay through the dots-to-logo morph after generation finishes.
  const [trackedGenerating, setTrackedGenerating] = useState(isGenerating);
  const [settlingMorph, setSettlingMorph] = useState(false);
  if (trackedGenerating !== isGenerating) {
    setTrackedGenerating(isGenerating);
    if (isGenerating) {
      setSettlingMorph(false);
    } else if (panelLoader === 'dotMorph' && !error) {
      setSettlingMorph(true);
    }
  }
  if (settlingMorph && (panelLoader !== 'dotMorph' || error)) {
    setSettlingMorph(false);
  }
  const showGeneratingPrompt = isGenerating || settlingMorph;

  const wrapperCss = useMemo(
    () =>
      css({
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        flex: '1 1 100%',
        minHeight,
        background: euiTheme.colors.emptyShade,
      }),
    [euiTheme.colors.emptyShade, minHeight]
  );

  const containerCss = useMemo(() => iframeContainerCss(minHeight), [minHeight]);

  return (
    <div css={wrapperCss} data-shared-item data-test-subj="customContentPanel">
      {error && (
        <KbnDangerCallout
          title={i18n.translate('xpack.customContent.error.title', {
            defaultMessage: 'Failed to render panel',
          })}
          style={{ margin: euiTheme.size.base }}
          announceOnMount
        >
          {error}
        </KbnDangerCallout>
      )}
      {!error && !showGeneratingPrompt && noContent && !isLoading && previewHtml == null && (
        <CustomContentEmptyPrompt
          isAiAvailable={isAiAvailable}
          onGenerateWithChat={onGenerateWithChat}
        />
      )}
      {previewHtml != null ? (
        <div css={containerCss}>
          <iframe css={iframeCss} srcDoc={previewHtml} sandbox="" title={IFRAME_TITLE} />
        </div>
      ) : (
        !error &&
        !noContent &&
        html && (
          <div css={containerCss}>
            <iframe
              css={iframeCss}
              srcDoc={html}
              sandbox={isInteractive ? CUSTOM_CONTENT_IFRAME_SANDBOX : ''}
              title={IFRAME_TITLE}
            />
          </div>
        )
      )}
      {showGeneratingPrompt && (
        <CustomContentGeneratingPrompt
          isLoading={isGenerating}
          onSettled={() => setSettlingMorph(false)}
        />
      )}
      {isLoading && <EuiProgress size="xs" color="accent" position="absolute" />}
    </div>
  );
};
