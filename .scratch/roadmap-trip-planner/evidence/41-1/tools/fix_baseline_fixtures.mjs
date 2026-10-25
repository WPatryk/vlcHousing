import fs from 'node:fs';
const root='D:/workspace/vlcHousing/worktrees/41-1-route-catalog';
const housing=`${root}/src/components/workspaces/housing/housing_workspace.test.ts`;
let text=fs.readFileSync(housing,'utf8');
text='import { buildMockProperty } from "../../../../tests/fixtures/factories";\n'+text;
text=text.replace(/(const mockProperties: Property\[\] = \[[\s\S]*?\n\];)/,block=>block.replace(/\{\r?\n    id:/g,'{\n    ...buildMockProperty(),\n    id:'));
fs.writeFileSync(housing,text);
const cargo=`${root}/src/components/workspaces/cargo/cargo_workspace.test.ts`;
text=fs.readFileSync(cargo,'utf8').replace(/^\s*updatedAt: new Date\(\)\.toISOString\(\),/gm,'');
text='import { buildMockCargoBox } from "../../../../tests/fixtures/factories";\n'+text;
// All six inline cargo fixtures predate the schema's volume/value fields.
text=text.replace(/(\{\r?\n\s+)(id: \d+,\r?\n\s+boxNumber:)/g,'$1...buildMockCargoBox(),\n    $2');
fs.writeFileSync(cargo,text);
