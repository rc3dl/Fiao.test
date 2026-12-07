import React from "react";
import { withBase } from "@/lib/withBase";
const SOURCES={horizontal:{file:"/Logo-fiao-120x40.svg",ratio:3},wide:{file:"/Logo-fiao-200x67.svg",ratio:200/67},large:{file:"/Logo-fiao-300x100.svg",ratio:3},mark:{file:"/Logo-fiao-64x64.svg",ratio:1}};
const MIN_HEIGHT={horizontal:24,wide:24,large:24,mark:48};
export default function BrandLogo({variant="horizontal",height=36,alt="FIA'O",className=""}){const source=SOURCES[variant]||SOURCES.horizontal;const h=Math.max(height,MIN_HEIGHT[variant]??24);return <img src={withBase(source.file)} alt={alt} width={Math.round(h*source.ratio)} height={h} style={{height:h,width:"auto"}} draggable={false} className={`select-none ${className}`.trim()}/>;}
