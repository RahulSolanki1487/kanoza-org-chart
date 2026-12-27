import type { Type } from '@angular/core';
import { BadDataComponent } from './scenarios/bad-data.component';
import { BasicsComponent } from './scenarios/basics.component';
import { DarkThemeComponent } from './scenarios/dark-theme.component';
import { DetailsComponent } from './scenarios/details.component';
import { EmptyComponent } from './scenarios/empty.component';
import { FieldsComponent } from './scenarios/fields.component';
import { KeyboardComponent } from './scenarios/keyboard.component';
import { LargeComponent } from './scenarios/large.component';
import { LayoutsComponent } from './scenarios/layouts.component';
import { LazyComponent } from './scenarios/lazy.component';
import { MethodsComponent } from './scenarios/methods.component';
import { NodeTypesComponent } from './scenarios/node-types.component';
import { SearchComponent } from './scenarios/search.component';
import { TemplatesComponent } from './scenarios/templates.component';
import { ToolbarOffComponent } from './scenarios/toolbar-off.component';

export interface Scenario {
  readonly label: string;
  readonly component: Type<unknown>;
}

/** The sidebar, in order. To add a scenario, write a component and list it here. */
export const SCENARIOS: readonly Scenario[] = [
  { label: 'Basics', component: BasicsComponent },
  { label: 'Layouts', component: LayoutsComponent },
  { label: 'Node types', component: NodeTypesComponent },
  { label: 'Search', component: SearchComponent },
  { label: 'Lazy loading', component: LazyComponent },
  { label: 'Details views', component: DetailsComponent },
  { label: 'Custom templates', component: TemplatesComponent },
  { label: 'Own field names', component: FieldsComponent },
  { label: 'Bad data', component: BadDataComponent },
  { label: '200 people', component: LargeComponent },
  { label: 'Methods and export', component: MethodsComponent },
  { label: 'Toolbar off', component: ToolbarOffComponent },
  { label: 'Dark theme', component: DarkThemeComponent },
  { label: 'Keyboard', component: KeyboardComponent },
  { label: 'Empty data', component: EmptyComponent },
];
