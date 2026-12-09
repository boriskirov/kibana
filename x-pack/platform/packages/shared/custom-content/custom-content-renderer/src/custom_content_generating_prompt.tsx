/*
 * Copyright Elasticsearch B.V. and/or licensed to Elasticsearch B.V. under one
 * or more contributor license agreements. Licensed under the Elastic License
 * 2.0; you may not use this file except in compliance with the Elastic License
 * 2.0.
 */

import React from 'react';
import { EuiSpacer, useEuiFontSize, useEuiTheme } from '@elastic/eui';
import { css } from '@emotion/react';
import { i18n } from '@kbn/i18n';
import { useLoader } from './loaders/use_loader';
import { useCustomPanelShimmer } from './loaders/use_custom_panel_shimmer';
import { MotionLoader } from './loaders/motion_loader';
import { ShimmeringText } from './shimmering_text';

const GENERATING_LOADER_SIZE = 16;
const DOT_MORPH_LOGO_SIZE = 24;

export interface CustomContentGeneratingPromptProps {
  /** False once generation has finished and a dot morph should gather into the logo. */
  isLoading?: boolean;
  /** Called once that gather has finished. */
  onSettled?: () => void;
}

export const CustomContentGeneratingPrompt = ({
  isLoading = true,
  onSettled,
}: CustomContentGeneratingPromptProps) => {
  const { euiTheme } = useEuiTheme();
  const statusFontSize = useEuiFontSize('s');
  const shimmer = useCustomPanelShimmer();
  const isDotMorph = useLoader('customPanel') === 'dotMorph';
  const title = i18n.translate('xpack.customContent.generating.title', {
    defaultMessage: 'Generating your panel...',
  });

  return (
    <div
      css={css({
        position: 'absolute',
        inset: 0,
        zIndex: euiTheme.levels.header,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: euiTheme.size.l,
        backgroundColor: euiTheme.colors.emptyShade,
      })}
      data-test-subj="customContentGeneratingPrompt"
      role="status"
      aria-live="polite"
    >
      <MotionLoader
        scenario="customPanel"
        size={isDotMorph ? DOT_MORPH_LOGO_SIZE : GENERATING_LOADER_SIZE}
        loadingSize={isDotMorph ? GENERATING_LOADER_SIZE : undefined}
        isLoading={isDotMorph ? isLoading : undefined}
        onSettled={isDotMorph ? onSettled : undefined}
        decorative
      />
      <EuiSpacer size="s" />
      <span
        css={css`
          ${statusFontSize}
          color: ${euiTheme.colors.textDisabled};
        `}
      >
        <ShimmeringText text={title} enabled={shimmer && isLoading} />
      </span>
    </div>
  );
};
