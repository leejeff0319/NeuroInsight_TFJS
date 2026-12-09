"use client";

import { useEffect } from "react";
import { useForm, ValidationError } from "@formspree/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const errorClass = "text-sm text-destructive";

function Contact() {
    const [state, handleSubmit] = useForm("xwpebknk");

    useEffect(() => {
        if (state.succeeded) toast.success("Thank you!");
    }, [state.succeeded]);

    if (state.succeeded) {
        return <p className="rounded-lg bg-success p-10 text-center text-2xl text-success-foreground">Thank you!</p>;
    }
    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" type="text" name="name" required className="h-10" />
                <ValidationError prefix="Name" field="name" errors={state.errors} className={errorClass} />
            </div>
            <div className="flex flex-col gap-2">
                <Label htmlFor="email">Email Address</Label>
                <Input id="email" type="email" name="email" required className="h-10" />
                <ValidationError prefix="Email" field="email" errors={state.errors} className={errorClass} />
            </div>
            <div className="flex flex-col gap-2">
                <Label htmlFor="message">Message</Label>
                <Textarea id="message" name="message" required className="min-h-36" />
                <ValidationError prefix="Message" field="message" errors={state.errors} className={errorClass} />
            </div>
            <ValidationError errors={state.errors} className={errorClass} />
            <Button type="submit" size="lg" disabled={state.submitting} className="h-10 self-start px-5">
                {state.submitting ? "Submitting..." : "Submit"}
            </Button>
        </form>
    );
}

export default Contact;
