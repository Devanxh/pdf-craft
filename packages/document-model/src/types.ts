export type ID = string;

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface Rect extends Point, Size {}

export interface Transform {
  rotation: number;
  scaleX: number;
  scaleY: number;
}

export interface TextStyle {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  italic: boolean;
  underline: boolean;
  color: string;
  align: 'left' | 'center' | 'right' | 'justify';
}

export interface BaseElement {
  id: ID;
  bounds: Rect;
  transform: Transform;
  opacity: number;
}

export interface TextElement extends BaseElement {
  type: 'text';
  text: string;
  style: TextStyle;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;
  mimeType: string;
}

export interface ShapeElement extends BaseElement {
  type: 'shape';
  shape: 'rectangle' | 'ellipse' | 'line';
  fill: string | null;
  stroke: string;
  strokeWidth: number;
}

export interface AnnotationElement extends BaseElement {
  type: 'annotation';
  annotationType: 'highlight' | 'underline' | 'strikeout' | 'freehand';
  color: string;
}

export type DocumentElement = TextElement | ImageElement | ShapeElement | AnnotationElement;

export interface PageModel {
  id: ID;
  width: number;
  height: number;
  rotation: number;
  elements: DocumentElement[];
}

export interface DocumentMetadata {
  title?: string;
  author?: string;
  subject?: string;
  creator?: string;
}

export interface DocumentModel {
  version: 1;
  id: ID;
  metadata: DocumentMetadata;
  pages: PageModel[];
}
