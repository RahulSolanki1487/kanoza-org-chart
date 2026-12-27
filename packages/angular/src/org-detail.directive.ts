import { Directive, TemplateRef, inject } from '@angular/core';
import type { OrgNode } from 'kanoza-orgchart-core';

export interface OrgDetailContext {
  readonly $implicit: OrgNode;
}

/**
 * Your own details content: `<ng-template orgDetail let-person>`. Used only with
 * `enableCustomDetails`; it wins over `detailTemplate`.
 */
@Directive({ selector: 'ng-template[orgDetail]', standalone: true })
export class OrgDetailDirective {
  readonly template = inject<TemplateRef<OrgDetailContext>>(TemplateRef);

  // Angular reads only the signature, so that `let-person` is typed.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard(_directive: OrgDetailDirective, _context: unknown): _context is OrgDetailContext {
    return true;
  }
}
