import * as React from "react";
import { renderHook } from "@testing-library/react";
import { FormProvider, useForm } from "react-hook-form";
import { describe, expect, it } from "vitest";

import { FormFieldContext, FormItemContext, useFormField } from "@/components/ui/form-context";
import { SidebarContext, useSidebar } from "@/components/ui/sidebar-context";

describe("Form context", () => {
  it("derives stable accessible IDs from the field and item contexts", () => {
    const { result } = renderHook(() => useFormField(), {
      wrapper: FormContextHarness,
    });

    expect(result.current.name).toBe("email");
    expect(result.current.formItemId).toBe("email-field-form-item");
    expect(result.current.formDescriptionId).toBe("email-field-form-item-description");
    expect(result.current.formMessageId).toBe("email-field-form-item-message");
  });

  it("rejects use outside FormField and FormItem providers", () => {
    expect(() => renderHook(() => useFormField())).toThrow(
      "useFormField should be used within <FormField>",
    );
  });

  it("reports a missing FormItem provider independently", () => {
    expect(() =>
      renderHook(() => useFormField(), {
        wrapper: FormFieldOnlyHarness,
      }),
    ).toThrow("useFormField should be used within <FormItem>");
  });
});

function FormContextHarness({ children }: { children: React.ReactNode }) {
  const form = useForm<{ email: string }>({ defaultValues: { email: "" } });

  return (
    <FormProvider {...form}>
      <FormFieldContext.Provider value={{ name: "email" }}>
        <FormItemContext.Provider value={{ id: "email-field" }}>
          {children}
        </FormItemContext.Provider>
      </FormFieldContext.Provider>
    </FormProvider>
  );
}

function FormFieldOnlyHarness({ children }: { children: React.ReactNode }) {
  const form = useForm<{ email: string }>({ defaultValues: { email: "" } });

  return (
    <FormProvider {...form}>
      <FormFieldContext.Provider value={{ name: "email" }}>{children}</FormFieldContext.Provider>
    </FormProvider>
  );
}

describe("Sidebar context", () => {
  it("returns the provider value through useSidebar", () => {
    const value = {
      state: "expanded" as const,
      open: true,
      setOpen: () => {},
      openMobile: false,
      setOpenMobile: () => {},
      isMobile: false,
      toggleSidebar: () => {},
    };

    const { result } = renderHook(() => useSidebar(), {
      wrapper: ({ children }) => (
        <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>
      ),
    });

    expect(result.current).toBe(value);
  });

  it("rejects use outside SidebarProvider", () => {
    expect(() => renderHook(() => useSidebar())).toThrow(
      "useSidebar must be used within a SidebarProvider.",
    );
  });
});
