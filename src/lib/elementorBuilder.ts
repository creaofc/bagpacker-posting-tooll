import crypto from "node:crypto";

function generateElementorId(prefix: string): string {
  const randomPart = crypto.randomBytes(4).toString("hex").slice(0, 7 - prefix.length);
  return `${prefix}${randomPart}`.slice(0, 7);
}

export interface ElementorWidgetElement {
  id: string;
  elType: "widget";
  widgetType: "html";
  settings: {
    html: string;
  };
  elements: [];
}

export interface ElementorContainerElement {
  id: string;
  elType: "container";
  isInner: false;
  settings: {
    content_width: "full";
    width: { unit: "%"; size: number; sizes: unknown[] };
    min_height: { unit: "px"; size: string; sizes: unknown[] };
    flex_direction: "column";
    flex_gap: { column: string; row: string; isLinked: boolean; unit: "px" };
    margin: {
      unit: "px";
      top: string;
      right: string;
      bottom: string;
      left: string;
      isLinked: boolean;
    };
    padding: {
      unit: "px";
      top: string;
      right: string;
      bottom: string;
      left: string;
      isLinked: boolean;
    };
  };
  elements: ElementorWidgetElement[];
}

export interface ElementorPostPayload {
  elements: ElementorContainerElement[];
  template: "elementor_canvas";
  meta: {
    _wp_page_template: "elementor_canvas";
    _elementor_edit_mode: "builder";
    _elementor_template_type: "wp-post";
    _elementor_version: string;
    _elementor_data: string;
    _elementor_css: string;
    _elementor_page_settings: {
      template: "elementor_canvas";
    };
  };
}

/**
 * Wraps the exact, untouched compiled blog HTML + CSS + JS inside a single
 * Full-Width Elementor Flexbox Container (margin: 0, padding: 0) with an HTML Widget.
 */
export function buildElementorFullWidthHtmlPayload(
  compiledHtml: string
): ElementorPostPayload {
  const containerId = generateElementorId("bp");
  const htmlWidgetId = generateElementorId("bh");

  const elements: ElementorContainerElement[] = [
    {
      id: containerId,
      elType: "container",
      isInner: false,
      settings: {
        content_width: "full",
        width: { unit: "%", size: 100, sizes: [] },
        min_height: { unit: "px", size: "", sizes: [] },
        flex_direction: "column",
        flex_gap: { column: "0", row: "0", isLinked: true, unit: "px" },
        margin: {
          unit: "px",
          top: "0",
          right: "0",
          bottom: "0",
          left: "0",
          isLinked: true,
        },
        padding: {
          unit: "px",
          top: "0",
          right: "0",
          bottom: "0",
          left: "0",
          isLinked: true,
        },
      },
      elements: [
        {
          id: htmlWidgetId,
          elType: "widget",
          widgetType: "html",
          settings: {
            html: compiledHtml,
          },
          elements: [],
        },
      ],
    },
  ];

  return {
    elements,
    template: "elementor_canvas",
    meta: {
      _wp_page_template: "elementor_canvas",
      _elementor_edit_mode: "builder",
      _elementor_template_type: "wp-post",
      _elementor_version: "3.25.0",
      _elementor_data: JSON.stringify(elements),
      _elementor_css: "",
      _elementor_page_settings: {
        template: "elementor_canvas",
      },
    },
  };
}
