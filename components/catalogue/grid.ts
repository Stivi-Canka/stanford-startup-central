/**
 * The folder grid (DESIGN.md §6.9): 3 columns from 1024px, 2 from 640px; 32px
 * between columns, 40px between rows. Each item and its folder span two subgrid
 * rows (the folder's tab and body, FolderFrame), so the covers in a row start
 * on one line however many lines a name's tab takes.
 */
export const FOLDER_GRID =
  "grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 [&>li]:row-span-2 [&>li]:grid [&>li]:grid-rows-subgrid [&>li]:gap-y-0 [&>li>*]:row-span-2 [&>li>*]:grid-rows-subgrid [&>li>*]:gap-y-0";
