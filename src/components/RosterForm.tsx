'use client'

import { useFormState } from 'react-dom'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { createRosterAction } from '@/lib/actions'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PlusCircle, XCircle, Calendar, Upload, Users, HomeIcon } from 'lucide-react'
import { SubmitButton } from './SubmitButton'

const formSchema = z.object({
  academicYear: z.string().regex(/^\d{4}-\d{2}$/, "Format must be YYYY-YY (e.g., 2025-26)"),
  semester: z.enum(['Odd', 'Even']),
  studentYear: z.enum(['1', '2', '3', '4']),
  examDates: z.array(z.object({ value: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/, "Format must be DD/MM/YYYY") })).min(1, "At least one exam date is required."),
  hallFile: z.instanceof(File).refine(file => file.size > 0, "Hall details file is required."),
  staffFile: z.instanceof(File).refine(file => file.size > 0, "Staff details file is required."),
});

type FormValues = z.infer<typeof formSchema>;

const initialState = {
  message: '',
};

export function RosterForm() {
  const [state, formAction] = useFormState(createRosterAction, initialState);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      academicYear: '',
      semester: 'Odd',
      studentYear: '1',
      examDates: [{ value: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "examDates",
  });

  return (
    <Form {...form}>
      <form action={formAction} className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>Academic & Examination Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <FormField
                control={form.control}
                name="academicYear"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Academic Year</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., 2025-26" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="semester"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Semester</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select semester" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Odd">Odd</SelectItem>
                        <SelectItem value="Even">Even</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="studentYear"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Student Year</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select year" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="1">1</SelectItem>
                        <SelectItem value="2">2</SelectItem>
                        <SelectItem value="3">3</SelectItem>
                        <SelectItem value="4">4</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="examDates"
              render={() => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Examination Dates</FormLabel>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => append({ value: '' })}
                      className="text-primary hover:text-primary"
                    >
                      <PlusCircle className="h-4 w-4 mr-2" />
                      Add Date
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {fields.map((field, index) => (
                      <div key={field.id} className="flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-muted-foreground" />
                        <FormField
                            control={form.control}
                            name={`examDates.${index}.value`}
                            render={({ field }) => (
                                <FormItem className="flex-grow">
                                    <FormControl>
                                        <Input placeholder="DD/MM/YYYY" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} className="text-destructive hover:text-destructive">
                          <XCircle className="h-5 w-5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                  <FormMessage>{form.formState.errors.examDates?.message}</FormMessage>
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>File Uploads</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField
              control={form.control}
              name="hallFile"
              render={({ field: { onChange, value, ...rest } }) => (
                <FormItem>
                  <FormLabel>Hall Details File</FormLabel>
                   <FormControl>
                      <div className="relative">
                        <HomeIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input type="file" accept=".csv" onChange={(e) => onChange(e.target.files?.[0])} {...rest} className="pl-10" />
                      </div>
                   </FormControl>
                  <FormDescription>Upload a CSV file with one hall name per line.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="staffFile"
              render={({ field: { onChange, value, ...rest } }) => (
                <FormItem>
                  <FormLabel>Staff Details File</FormLabel>
                   <FormControl>
                     <div className="relative">
                        <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input type="file" accept=".csv" onChange={(e) => onChange(e.target.files?.[0])} {...rest} className="pl-10" />
                      </div>
                   </FormControl>
                  <FormDescription>Upload a CSV file with columns: S.No, Name, Dept, Duty Date (DD/MM/YYYY).</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {state?.message && <p className="text-sm font-medium text-destructive">{state.message}</p>}

        <div className="flex justify-end">
          <SubmitButton size="lg" className="bg-accent hover:bg-accent/90 text-accent-foreground">
            <Upload className="mr-2 h-4 w-4" />
            Generate Roster
          </SubmitButton>
        </div>
      </form>
    </Form>
  )
}
