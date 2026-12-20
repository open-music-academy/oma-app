// Development only (Phase 5, step 3): Ant Design's components and shadcn/ui's (style radix-nova, D-052) side by
// side, for the user's approval of the look before components are migrated. Served at /ui-sample when NODE_ENV is
// "development" (ui-sample-controller.js); not translated.
import React, { useEffect, useState } from 'react';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import JsPageTemplate from '../page-template.jsx';
import { Alert as AntdAlert, Badge as AntdBadge } from 'antd';
import { Button as AntdButton, Checkbox as AntdCheckbox, Collapse, Dropdown, Form, Input } from 'antd';
import { Modal, Popover as AntdPopover, Radio, Select as AntdSelect, Spin, Switch as AntdSwitch } from 'antd';
import { Table as AntdTable, Tabs as AntdTabs, Tag, Tooltip as AntdTooltip } from 'antd';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion.tsx';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert.tsx';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '../ui/alert-dialog.tsx';
import { Badge } from '../ui/badge.tsx';
import { Button } from '../ui/button.tsx';
import { Checkbox } from '../ui/checkbox.tsx';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '../ui/dialog.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '../ui/dropdown-menu.tsx';
import { Field, FieldDescription, FieldError, FieldLabel } from '../ui/field.tsx';
import { Input as UiInput } from '../ui/input.tsx';
import { Label } from '../ui/label.tsx';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover.tsx';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select.tsx';
import { Spinner } from '../ui/spinner.tsx';
import { Switch } from '../ui/switch.tsx';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table.tsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs.tsx';
import { Textarea } from '../ui/textarea.tsx';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip.tsx';
// shadcn/ui's style radix-vega, for comparison with radix-nova until the style is decided
import { Button as VegaButton } from '../ui-vega/button.tsx';
import { Field as VegaField, FieldDescription as VegaFieldDescription } from '../ui-vega/field.tsx';
import { FieldError as VegaFieldError, FieldLabel as VegaFieldLabel } from '../ui-vega/field.tsx';
import { Input as VegaInput } from '../ui-vega/input.tsx';
import { Select as VegaSelect, SelectContent as VegaSelectContent } from '../ui-vega/select.tsx';
import { SelectItem as VegaSelectItem, SelectTrigger as VegaSelectTrigger } from '../ui-vega/select.tsx';
import { SelectValue as VegaSelectValue } from '../ui-vega/select.tsx';
import { Textarea as VegaTextarea } from '../ui-vega/textarea.tsx';

// PageTemplate is JavaScript: TypeScript infers its props from the default values (children = null)
const PageTemplate = JsPageTemplate as unknown as React.ComponentType<{ children: React.ReactNode }>;

const INSTRUMENTS = [
  { value: 'piano', label: 'Piano' },
  { value: 'violin', label: 'Violin' },
  { value: 'flute', label: 'Flute' }
];

const TABLE_ROWS = [
  { key: '1', title: 'Basics of Harmony', author: 'Clara', updated: '2026-12-01' },
  { key: '2', title: 'Rhythm for Beginners', author: 'Johann', updated: '2026-11-14' },
  { key: '3', title: 'Ear Training', author: 'Fanny', updated: '2026-10-30' }
];

const TABLE_COLUMNS = [
  { title: 'Title', dataIndex: 'title', key: 'title' },
  { title: 'Author', dataIndex: 'author', key: 'author' },
  { title: 'Last update', dataIndex: 'updated', key: 'updated' }
];

const DROPDOWN_ITEMS = [
  { key: 'edit', label: 'Edit' },
  { key: 'duplicate', label: 'Duplicate' },
  { type: 'divider' as const },
  { key: 'delete', label: 'Delete', danger: true }
];

type ComparisonProps = {
  title: string;
  antd: React.ReactNode;
  shadcn: React.ReactNode;
  vega?: React.ReactNode;
};

function Comparison({ title, antd, shadcn, vega = null }: ComparisonProps) {
  const columns = [
    { label: 'Ant Design (today)', content: antd },
    { label: vega ? 'shadcn/ui radix-nova (chosen)' : 'shadcn/ui', content: shadcn },
    ...(vega ? [{ label: 'shadcn/ui radix-vega (classic)', content: vega }] : [])
  ];
  return (
    <section className="mb-10">
      <h2>{title}</h2>
      <div className={vega ? 'grid grid-cols-1 gap-6 lg:grid-cols-3' : 'grid grid-cols-1 gap-6 md:grid-cols-2'}>
        {columns.map(column => (
          <div key={column.label} className="rounded-lg border border-dashed border-border p-4">
            <div className="mb-3 text-xs uppercase tracking-wide text-muted-foreground">{column.label}</div>
            {column.content}
          </div>
        ))}
      </div>
    </section>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="mb-3 flex flex-wrap items-center gap-3">{children}</div>;
}

function UiSample() {
  const [useAppFontSize, setUseAppFontSize] = useState(false);

  // shadcn/ui's controls use Tailwind's text-sm (14 px); the application's controls 15.5 px. The variable is set on
  // the root element, so that the menus and dialogs that open outside this page's elements change as well.
  useEffect(() => {
    const rootStyle = document.documentElement.style;
    if (useAppFontSize) {
      rootStyle.setProperty('--text-sm', 'var(--oma-font-size)');
    } else {
      rootStyle.removeProperty('--text-sm');
    }
    return () => {
      rootStyle.removeProperty('--text-sm');
    };
  }, [useAppFontSize]);

  const showAntdConfirm = () => {
    Modal.confirm({
      title: 'Delete the document?',
      content: 'The document and all its revisions are deleted. This cannot be undone.',
      okText: 'Delete',
      okButtonProps: { danger: true },
      cancelText: 'Cancel'
    });
  };

  return (
    <PageTemplate>
      <TooltipProvider>
        <div className="UiSamplePage">
          <h1 className="u-page-title">Ant Design and shadcn/ui</h1>
          <p>
            Development only. Each section shows a component type with Ant Design, as the application looks today, and
            with shadcn/ui (style radix-nova, the application's primary color, text color, border color and radius).
            Buttons, text fields, form fields and select also show shadcn/ui's classic style radix-vega.
          </p>
          <div className="mb-10 flex items-center gap-3">
            <Switch id="ui-sample-font-size" checked={useAppFontSize} onCheckedChange={setUseAppFontSize} />
            <Label htmlFor="ui-sample-font-size">
              shadcn/ui's controls with the application's font size (15.5 px instead of 14 px)
            </Label>
          </div>

          <Comparison
            title="Buttons"
            antd={
              <>
                <Row>
                  <AntdButton type="primary">Primary</AntdButton>
                  <AntdButton>Default</AntdButton>
                  <AntdButton type="dashed">Dashed</AntdButton>
                  <AntdButton type="text">Text</AntdButton>
                  <AntdButton type="link">Link</AntdButton>
                  <AntdButton danger>Danger</AntdButton>
                  <AntdButton disabled>Disabled</AntdButton>
                </Row>
                <Row>
                  <AntdButton size="small">Small</AntdButton>
                  <AntdButton>Middle</AntdButton>
                  <AntdButton size="large">Large</AntdButton>
                  <AntdButton type="primary" icon={<IconPlus size={16} />}>
                    Create
                  </AntdButton>
                  <AntdButton icon={<IconTrash size={16} />} />
                </Row>
              </>
            }
            shadcn={
              <>
                <Row>
                  <Button>Default</Button>
                  <Button variant="outline">Outline</Button>
                  <Button variant="secondary">Secondary</Button>
                  <Button variant="ghost">Ghost</Button>
                  <Button variant="link">Link</Button>
                  <Button variant="destructive">Destructive</Button>
                  <Button disabled>Disabled</Button>
                </Row>
                <Row>
                  <Button size="sm" variant="outline">
                    Small
                  </Button>
                  <Button variant="outline">Default</Button>
                  <Button size="lg" variant="outline">
                    Large
                  </Button>
                  <Button>
                    <IconPlus data-icon="inline-start" />
                    Create
                  </Button>
                  <Button variant="outline" size="icon" aria-label="Delete">
                    <IconTrash />
                  </Button>
                </Row>
              </>
            }
            vega={
              <>
                <Row>
                  <VegaButton>Default</VegaButton>
                  <VegaButton variant="outline">Outline</VegaButton>
                  <VegaButton variant="secondary">Secondary</VegaButton>
                  <VegaButton variant="ghost">Ghost</VegaButton>
                  <VegaButton variant="link">Link</VegaButton>
                  <VegaButton variant="destructive">Destructive</VegaButton>
                  <VegaButton disabled>Disabled</VegaButton>
                </Row>
                <Row>
                  <VegaButton size="sm" variant="outline">
                    Small
                  </VegaButton>
                  <VegaButton variant="outline">Default</VegaButton>
                  <VegaButton size="lg" variant="outline">
                    Large
                  </VegaButton>
                  <VegaButton>
                    <IconPlus data-icon="inline-start" />
                    Create
                  </VegaButton>
                  <VegaButton variant="outline" size="icon" aria-label="Delete">
                    <IconTrash />
                  </VegaButton>
                </Row>
              </>
            }
          />

          <Comparison
            title="Text fields"
            antd={
              <div className="grid gap-3">
                <Input placeholder="Title" />
                <Input defaultValue="Basics of Harmony" />
                <Input status="error" defaultValue="An invalid value" />
                <Input disabled defaultValue="Disabled" />
                <Input.TextArea rows={3} placeholder="Description" />
              </div>
            }
            shadcn={
              <div className="grid gap-3">
                <UiInput placeholder="Title" />
                <UiInput defaultValue="Basics of Harmony" />
                <UiInput aria-invalid defaultValue="An invalid value" />
                <UiInput disabled defaultValue="Disabled" />
                <Textarea rows={3} placeholder="Description" />
              </div>
            }
            vega={
              <div className="grid gap-3">
                <VegaInput placeholder="Title" />
                <VegaInput defaultValue="Basics of Harmony" />
                <VegaInput aria-invalid defaultValue="An invalid value" />
                <VegaInput disabled defaultValue="Disabled" />
                <VegaTextarea rows={3} placeholder="Description" />
              </div>
            }
          />

          <Comparison
            title="Form fields with label, help and validation"
            antd={
              <Form layout="vertical">
                <Form.Item label="Email" extra="We send the confirmation to this address.">
                  <Input placeholder="name@example.com" />
                </Form.Item>
                <Form.Item label="Password" validateStatus="error" help="Please enter a password">
                  <Input.Password />
                </Form.Item>
              </Form>
            }
            shadcn={
              <div className="grid gap-6">
                <Field>
                  <FieldLabel htmlFor="ui-sample-email">Email</FieldLabel>
                  <UiInput id="ui-sample-email" placeholder="name@example.com" />
                  <FieldDescription>We send the confirmation to this address.</FieldDescription>
                </Field>
                <Field data-invalid>
                  <FieldLabel htmlFor="ui-sample-password">Password</FieldLabel>
                  <UiInput id="ui-sample-password" type="password" aria-invalid />
                  <FieldError>Please enter a password</FieldError>
                </Field>
              </div>
            }
            vega={
              <div className="grid gap-6">
                <VegaField>
                  <VegaFieldLabel htmlFor="ui-sample-vega-email">Email</VegaFieldLabel>
                  <VegaInput id="ui-sample-vega-email" placeholder="name@example.com" />
                  <VegaFieldDescription>We send the confirmation to this address.</VegaFieldDescription>
                </VegaField>
                <VegaField data-invalid>
                  <VegaFieldLabel htmlFor="ui-sample-vega-password">Password</VegaFieldLabel>
                  <VegaInput id="ui-sample-vega-password" type="password" aria-invalid />
                  <VegaFieldError>Please enter a password</VegaFieldError>
                </VegaField>
              </div>
            }
          />

          <Comparison
            title="Select"
            antd={<AntdSelect className="w-60" placeholder="Choose an instrument" options={INSTRUMENTS} />}
            shadcn={
              <Select>
                <SelectTrigger className="w-60">
                  <SelectValue placeholder="Choose an instrument" />
                </SelectTrigger>
                <SelectContent>
                  {INSTRUMENTS.map(instrument => (
                    <SelectItem key={instrument.value} value={instrument.value}>
                      {instrument.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
            vega={
              <VegaSelect>
                <VegaSelectTrigger className="w-60">
                  <VegaSelectValue placeholder="Choose an instrument" />
                </VegaSelectTrigger>
                <VegaSelectContent>
                  {INSTRUMENTS.map(instrument => (
                    <VegaSelectItem key={instrument.value} value={instrument.value}>
                      {instrument.label}
                    </VegaSelectItem>
                  ))}
                </VegaSelectContent>
              </VegaSelect>
            }
          />

          <Comparison
            title="Checkbox, radio buttons and switch"
            antd={
              <>
                <Row>
                  <AntdCheckbox defaultChecked>Public</AntdCheckbox>
                  <AntdCheckbox>Archived</AntdCheckbox>
                </Row>
                <Row>
                  <Radio.Group
                    defaultValue="private"
                    options={['private', 'public'].map(value => ({ value, label: value }))}
                  />
                </Row>
                <Row>
                  <AntdSwitch defaultChecked /> Notifications
                </Row>
              </>
            }
            shadcn={
              <>
                <Row>
                  <Checkbox id="ui-sample-public" defaultChecked />
                  <Label htmlFor="ui-sample-public">Public</Label>
                  <Checkbox id="ui-sample-archived" />
                  <Label htmlFor="ui-sample-archived">Archived</Label>
                </Row>
                <Row>
                  <RadioGroup defaultValue="private" className="flex gap-4">
                    {['private', 'public'].map(value => (
                      <div key={value} className="flex items-center gap-2">
                        <RadioGroupItem id={`ui-sample-${value}`} value={value} />
                        <Label htmlFor={`ui-sample-${value}`}>{value}</Label>
                      </div>
                    ))}
                  </RadioGroup>
                </Row>
                <Row>
                  <Switch id="ui-sample-notifications" defaultChecked />
                  <Label htmlFor="ui-sample-notifications">Notifications</Label>
                </Row>
              </>
            }
          />

          <Comparison
            title="Tooltip, popover and menu"
            antd={
              <Row>
                <AntdTooltip title="Show version history">
                  <AntdButton>Tooltip</AntdButton>
                </AntdTooltip>
                <AntdPopover title="Licenses" content="CC BY-SA 4.0 and two more">
                  <AntdButton>Popover</AntdButton>
                </AntdPopover>
                <Dropdown menu={{ items: DROPDOWN_ITEMS }} trigger={['click']}>
                  <AntdButton>Menu</AntdButton>
                </Dropdown>
              </Row>
            }
            shadcn={
              <Row>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="outline">Tooltip</Button>
                  </TooltipTrigger>
                  <TooltipContent>Show version history</TooltipContent>
                </Tooltip>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline">Popover</Button>
                  </PopoverTrigger>
                  <PopoverContent>
                    <div className="font-medium">Licenses</div>
                    <div>CC BY-SA 4.0 and two more</div>
                  </PopoverContent>
                </Popover>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline">Menu</Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem>Edit</DropdownMenuItem>
                    <DropdownMenuItem>Duplicate</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </Row>
            }
          />

          <Comparison
            title="Dialog and confirmation"
            antd={<AntdDialogs onConfirm={showAntdConfirm} />}
            shadcn={
              <Row>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline">Dialog</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>New document category</DialogTitle>
                      <DialogDescription>The category groups documents on its own page.</DialogDescription>
                    </DialogHeader>
                    <Field>
                      <FieldLabel htmlFor="ui-sample-category">Name</FieldLabel>
                      <UiInput id="ui-sample-category" />
                    </Field>
                    <DialogFooter>
                      <DialogClose asChild>
                        <Button variant="outline">Cancel</Button>
                      </DialogClose>
                      <Button>Create</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline">Confirmation</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete the document?</AlertDialogTitle>
                      <AlertDialogDescription>
                        The document and all its revisions are deleted. This cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction variant="destructive">Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </Row>
            }
          />

          <Comparison
            title="Tabs"
            antd={
              <AntdTabs
                items={[
                  { key: 'activities', label: 'Activities', children: 'The latest changes to your documents.' },
                  { key: 'settings', label: 'Settings', children: 'Your profile and notifications.' }
                ]}
              />
            }
            shadcn={
              <Tabs defaultValue="activities">
                <TabsList>
                  <TabsTrigger value="activities">Activities</TabsTrigger>
                  <TabsTrigger value="settings">Settings</TabsTrigger>
                </TabsList>
                <TabsContent value="activities">The latest changes to your documents.</TabsContent>
                <TabsContent value="settings">Your profile and notifications.</TabsContent>
              </Tabs>
            }
          />

          <Comparison
            title="Collapse and accordion"
            antd={
              <Collapse
                items={[
                  { key: 'announcement', label: 'Announcement', children: 'Shown on every page.' },
                  { key: 'help', label: 'Help links', children: 'Shown on the dashboard.' }
                ]}
              />
            }
            shadcn={
              <Accordion type="single" collapsible>
                <AccordionItem value="announcement">
                  <AccordionTrigger>Announcement</AccordionTrigger>
                  <AccordionContent>Shown on every page.</AccordionContent>
                </AccordionItem>
                <AccordionItem value="help">
                  <AccordionTrigger>Help links</AccordionTrigger>
                  <AccordionContent>Shown on the dashboard.</AccordionContent>
                </AccordionItem>
              </Accordion>
            }
          />

          <Comparison
            title="Tags, badges and alerts"
            antd={
              <>
                <Row>
                  <Tag>harmony</Tag>
                  <Tag color="blue">rhythm</Tag>
                  <AntdBadge count={3}>
                    <AntdButton>Notifications</AntdButton>
                  </AntdBadge>
                </Row>
                <div className="grid gap-3">
                  <AntdAlert type="info" message="The document is part of a room." showIcon />
                  <AntdAlert
                    type="error"
                    message="The file is too large."
                    description="Files may have at most 250 MB."
                    showIcon
                  />
                </div>
              </>
            }
            shadcn={
              <>
                <Row>
                  <Badge variant="outline">harmony</Badge>
                  <Badge variant="secondary">rhythm</Badge>
                  <Badge>3</Badge>
                </Row>
                <div className="grid gap-3">
                  <Alert>
                    <AlertTitle>The document is part of a room.</AlertTitle>
                  </Alert>
                  <Alert variant="destructive">
                    <AlertTitle>The file is too large.</AlertTitle>
                    <AlertDescription>Files may have at most 250 MB.</AlertDescription>
                  </Alert>
                </div>
              </>
            }
          />

          <Comparison
            title="Table"
            antd={<AntdTable dataSource={TABLE_ROWS} columns={TABLE_COLUMNS} pagination={false} size="middle" />}
            shadcn={
              <Table>
                <TableHeader>
                  <TableRow>
                    {TABLE_COLUMNS.map(column => (
                      <TableHead key={column.key}>{column.title}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {TABLE_ROWS.map(row => (
                    <TableRow key={row.key}>
                      <TableCell>{row.title}</TableCell>
                      <TableCell>{row.author}</TableCell>
                      <TableCell>{row.updated}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            }
          />

          <Comparison
            title="Loading"
            antd={
              <Row>
                <Spin />
              </Row>
            }
            shadcn={
              <Row>
                <Spinner className="size-6" />
              </Row>
            }
          />
        </div>
      </TooltipProvider>
    </PageTemplate>
  );
}

function AntdDialogs({ onConfirm }: { onConfirm: () => void }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Row>
      <AntdButton onClick={() => setIsOpen(true)}>Dialog</AntdButton>
      <Modal
        open={isOpen}
        title="New document category"
        okText="Create"
        onOk={() => setIsOpen(false)}
        onCancel={() => setIsOpen(false)}
      >
        <p>The category groups documents on its own page.</p>
        <Form layout="vertical">
          <Form.Item label="Name">
            <Input />
          </Form.Item>
        </Form>
      </Modal>
      <AntdButton onClick={onConfirm}>Confirmation</AntdButton>
    </Row>
  );
}

export default UiSample;
