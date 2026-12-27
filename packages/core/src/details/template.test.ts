import { describe, expect, it } from 'vitest';
import { renderDetailTemplate } from './template';

const render = (template: string, x = '', y = '') =>
  renderDetailTemplate(template, (key) => new Map([['x', x], ['y', y]]).get(key) ?? '');

describe('renderDetailTemplate', () => {
  it('keeps a template without placeholders as it is', () => {
    const html = `<!DOCTYPE html><!-- a --><a href='x' b c=d disabled/>1 &amp; { {{ </a ><script>if (a<b) "</b>"</script>`;
    expect(render(html)).toBe(html);
  });

  it('escapes text, and does not expand placeholders in values', () => {
    expect(render('<p>{{ x }}{{nope}}</p>', `<img src=x onerror="a('b')">&{{y}}`, 'no')).toBe(
      '<p>&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;{{y}}</p>',
    );
  });

  it.each([
    ['<i title="{{x}}">', '<i title="&quot; onclick=&#39;a&#39; &gt;">'],
    ["<i title='{{x}}'>", "<i title='&quot; onclick=&#39;a&#39; &gt;'>"],
    ['<i title={{x}}>', '<i title="&quot; onclick=&#39;a&#39; &gt;">'],
    ['<i title = a{{x}} id=b>', '<i title = "a&quot; onclick=&#39;a&#39; &gt;" id=b>'],
  ])('keeps a value inside the attribute in %s', (template, expected) => {
    expect(render(template, `" onclick='a' >`)).toBe(expected);
  });

  it('keeps an empty unquoted value from taking the next attribute', () => {
    expect(render('<i title={{x}} id=b>')).toBe('<i title="" id=b>');
  });

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    ' \u0001\tjavascript:alert(1)',
    'java\nscript:alert(1)',
    'java\u0000script\u200b:alert(1)',
    'javascript&colon;alert(1)',
    'java&Tab;script:alert(1)',
    '&#106;avascript:alert(1)',
    '&#x6A;avascript&#58;alert(1)',
    '&#0000106avascript:alert(1)',
    '&amp;#106;avascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'blob:https://example.com/1',
    'view-source:javascript:alert(1)',
  ])('drops URL %j', (url) => {
    expect(render('<a href="{{x}}">', url)).toBe('<a href="">');
    expect(render('<a HREF={{x}}>', url)).toBe('<a HREF="">');
    expect(render("<svg><a xlink:href='{{x}}'>", url)).toBe("<svg><a xlink:href=''>");
    expect(render('<form action="{{x}}"><button formaction="{{x}}">', url)).toBe('<form action=""><button formaction="">');
    expect(render('<img srcset="a.png 1x, {{x}} 2x">', url)).toBe('<img srcset="a.png 1x,  2x">');
  });

  it('checks a scheme spread over the template and several values', () => {
    expect(render('<a href="{{x}}{{y}}">', 'javascript', ':alert(1)')).toBe('<a href="">');
    expect(render('<a href="java{{x}}">', 'script:alert(1)')).toBe('<a href="java">');
    expect(render('<a href="&#{{x}}">', '106;avascript:alert(1)')).toBe('<a href="&#">');
    expect(render(`<a href="javascript:f('{{x}}')">`, 'a')).toBe(`<a href="javascript:f('')">`);
  });

  it.each([
    ['{{x}}', 'https://example.com/?a=1&b=2:3', 'https://example.com/?a=1&amp;b=2:3'],
    ['{{x}}', '/photos/a:b.png', '/photos/a:b.png'],
    ['mailto:{{x}}', 'a@example.com', 'mailto:a@example.com'],
    ['TEL:{{x}}', '+1555', 'TEL:+1555'],
    ['msteams://chat/{{x}}', 'a', 'msteams://chat/a'],
  ])('keeps URL %s with %s', (href, x, expected) => {
    expect(render(`<a href="${href}">`, x)).toBe(`<a href="${expected}">`);
  });

  it('keeps safe URLs in a list', () => {
    expect(render('<img srcset="{{x}} 1x, {{y}} 2x">', 'https://e.com/a.png', '/b.png')).toBe(
      '<img srcset="https://e.com/a.png 1x, /b.png 2x">',
    );
  });

  it.each([
    ['<script>var a = "{{x}}";</script>{{x}}', '<script>var a = "";</script>v'],
    ['<SCRIPT>{{x}}</script >{{x}}', '<SCRIPT></script >v'],
    ['<script>"</scripty>{{x}}"', '<script>"</scripty>"'],
    ['<script src="{{x}}"></script>', '<script src=""></script>'],
    ['<style>a { color: {{x}} }</style>', '<style>a { color:  }</style>'],
    ['<p style="color:{{x}}">', '<p style="color:">'],
    ['<b onclick="f(\'{{x}}\')">', '<b onclick="f(\'\')">'],
    ['<b title="a"OnClick={{x}}>', '<b title="a"OnClick="">'],
    ['<b on{{y}}click="{{x}}">', '<b onclick="">'],
    ['<iframe srcdoc="{{x}}">{{x}}', '<iframe srcdoc="">'],
    ['<!-- {{x}} -->{{x}}', '<!--  -->v'],
    ['<!-->{{x}}', '<!-->v'],
    ['<{{x}}>', '&lt;v>'],
    ['</{{x}}>', '</>'],
    ['<scr{{x}}ipt>{{x}}</script>', '<script></script>'],
    ['<b {{x}} {{x}}="{{x}}" id=a>', '<b   id=a>'],
    ['a < {{x}}', 'a &lt; v'],
  ])('gives a value no say in %s', (template, expected) => {
    expect(render(template, 'v')).toBe(expected);
  });

  it.each(['<', '<a', '<a href', '<a href=', '<a href="{{x}}', '<!--', '<script>', '{{', '{{x', '<a =', '<a b="{{'])(
    'ends for the unfinished template %j',
    (template) => {
      expect(render(template, 'v')).toEqual(expect.any(String));
    },
  );

  it('handles long input quickly', () => {
    const long = '<a b="{{x}}" {{'.repeat(5_000);
    expect(render(long, 'v').length).toBeGreaterThan(5_000);
    expect(render('<a href="{{x}}">', `&${'amp;'.repeat(100_000)}`)).toContain('&amp;');
  });
});
