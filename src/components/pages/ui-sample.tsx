// Development only (Phase 5, step 3): shadcn/ui's components (style radix-nova, D-052), shown beside Ant Design's
// for the user's approval of the look before components were migrated; since antd was removed (step 14) alone. Served at /ui-sample when NODE_ENV is
// "development" (ui-sample-controller.js); not translated.
import React from 'react';
import { IconCircleXFilled, IconInfoCircleFilled, IconPlus, IconTrash } from '@tabler/icons-react';
import JsPageTemplate from '../page-template.jsx';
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
import { pageTitleClassName } from '../utility-classes.ts';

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

type ComparisonProps = {
  title: string;
  shadcn: React.ReactNode;
};

// Since Phase 5, step 14 (antd removed) only the shadcn/ui side of the comparison is left
function Comparison({ title, shadcn }: ComparisonProps) {
  return (
    <section className="mb-10">
      <h2>{title}</h2>
      <div className="rounded-lg border border-dashed border-border p-4">{shadcn}</div>
    </section>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return <div className="mb-3 flex flex-wrap items-center gap-3">{children}</div>;
}

function UiSample() {
  return (
    <PageTemplate>
      <TooltipProvider>
        <div className="UiSamplePage">
          <h1 className={pageTitleClassName}>shadcn/ui</h1>
          <p>
            Development only. Each section shows a component type with shadcn/ui (style radix-nova, adapted to Ant
            Design's look, D-060).
          </p>
          <Comparison
            title="Buttons"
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
          />

          <Comparison
            title="Text fields"
            shadcn={
              <div className="grid gap-3">
                <UiInput placeholder="Title" />
                <UiInput defaultValue="Basics of Harmony" />
                <UiInput aria-invalid defaultValue="An invalid value" />
                <UiInput disabled defaultValue="Disabled" />
                <Textarea rows={3} placeholder="Description" />
              </div>
            }
          />

          <Comparison
            title="Form fields with label, help and validation"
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
          />

          <Comparison
            title="Select"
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
          />

          <Comparison
            title="Checkbox, radio buttons and switch"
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
            shadcn={
              <>
                <Row>
                  <Badge>harmony</Badge>
                  <Badge variant="secondary">rhythm</Badge>
                  <span className="relative inline-flex">
                    <Button variant="outline">Notifications</Button>
                    <Badge variant="count" className="absolute top-0 right-0 translate-x-1/2 -translate-y-1/2">
                      3
                    </Badge>
                  </span>
                </Row>
                <div className="grid gap-3">
                  <Alert>
                    <IconInfoCircleFilled />
                    <AlertTitle>The document is part of a room.</AlertTitle>
                  </Alert>
                  <Alert variant="destructive">
                    <IconCircleXFilled className="size-[26px]" />
                    <AlertTitle>The file is too large.</AlertTitle>
                    <AlertDescription>Files may have at most 250 MB.</AlertDescription>
                  </Alert>
                </div>
              </>
            }
          />

          <Comparison
            title="Table"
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

export default UiSample;
