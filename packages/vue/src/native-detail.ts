import type { OrgNode } from 'kanoza-orgchart-core';
import type { FunctionalComponent, VNodeChild } from 'vue';

/** The `#detail` slot of the chart, handed down to where the details are drawn. */
export type RenderDetail = (props: { person: OrgNode }) => VNodeChild;

/** A component of its own, so that a new slot function does not remount what it has drawn. */
export const NativeDetail: FunctionalComponent<{ render: RenderDetail; person: OrgNode }> = ({ render, person }) =>
  render({ person });

NativeDetail.props = ['render', 'person'];
