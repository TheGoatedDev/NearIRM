"use client";

import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/trpc/react";

type VerificationStep = "enter-phone" | "enter-code" | "success";

interface WhatsAppVerificationDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	organizationId: string;
	currentPhone: string | null;
	onVerified: () => void;
}

const phoneRegex = /^\+[1-9]\d{1,14}$/;

export function WhatsAppVerificationDialog({
	open,
	onOpenChange,
	organizationId,
	currentPhone,
	onVerified,
}: WhatsAppVerificationDialogProps) {
	const [step, setStep] = useState<VerificationStep>("enter-phone");
	const [phone, setPhone] = useState(currentPhone ?? "");
	const [code, setCode] = useState("");
	const [phoneError, setPhoneError] = useState("");

	const utils = api.useUtils();

	const updatePhone = api.preferences.update.useMutation({
		onError: (error) => {
			toast.error(error.message);
		},
	});

	const sendCode = api.preferences.sendVerificationCode.useMutation({
		onSuccess: () => {
			setStep("enter-code");
			toast.success("Verification code sent to your WhatsApp");
		},
		onError: (error) => {
			toast.error(error.message);
		},
	});

	const verifyCode = api.preferences.verifyWhatsApp.useMutation({
		onSuccess: () => {
			setStep("success");
			toast.success("WhatsApp verified successfully");
			utils.preferences.get.invalidate();
		},
		onError: (error) => {
			toast.error(error.message);
		},
	});

	const handleOpenChange = (newOpen: boolean) => {
		if (!newOpen) {
			// Reset all state when dialog closes
			setStep("enter-phone");
			setPhone(currentPhone ?? "");
			setCode("");
			setPhoneError("");
		}
		onOpenChange(newOpen);
	};

	const validatePhone = (value: string) => {
		if (!value) {
			setPhoneError("Phone number is required");
			return false;
		}
		if (!phoneRegex.test(value)) {
			setPhoneError(
				"Phone number must be in E.164 format (e.g., +1234567890)",
			);
			return false;
		}
		setPhoneError("");
		return true;
	};

	const handlePhoneBlur = () => {
		if (phone) {
			validatePhone(phone);
		}
	};

	const handleContinue = async () => {
		if (!validatePhone(phone)) {
			return;
		}

		// Save phone number first
		await updatePhone.mutateAsync({
			organizationId,
			whatsappPhoneNumber: phone,
		});

		// Then send verification code
		await sendCode.mutateAsync({ organizationId });
	};

	const handleVerify = async () => {
		await verifyCode.mutateAsync({
			organizationId,
			code,
		});
	};

	const handleResendCode = async () => {
		await sendCode.mutateAsync({ organizationId });
	};

	const handleDone = () => {
		onVerified();
		handleOpenChange(false);
	};

	const isPending =
		updatePhone.isPending || sendCode.isPending || verifyCode.isPending;
	const isPhoneValid = phone && !phoneError && phoneRegex.test(phone);
	const isCodeValid = code.length === 6;

	return (
		<Dialog onOpenChange={handleOpenChange} open={open}>
			<DialogContent>
				{step === "enter-phone" && (
					<>
						<DialogHeader>
							<DialogTitle>Set Up WhatsApp</DialogTitle>
							<DialogDescription>
								Enter your phone number to receive WhatsApp
								notifications. We&apos;ll send a verification
								code.
							</DialogDescription>
						</DialogHeader>
						<div className="space-y-4 py-4">
							<div className="space-y-2">
								<Label htmlFor="phone">Phone Number</Label>
								<Input
									aria-invalid={Boolean(phoneError)}
									id="phone"
									onBlur={handlePhoneBlur}
									onChange={(e) => {
										setPhone(e.target.value);
										if (phoneError) {
											setPhoneError("");
										}
									}}
									placeholder="+1234567890"
									type="tel"
									value={phone}
								/>
								<p className="text-sm text-muted-foreground">
									Enter in E.164 format (e.g., +1234567890)
								</p>
								{phoneError && (
									<p className="text-sm text-destructive">
										{phoneError}
									</p>
								)}
							</div>
						</div>
						<DialogFooter>
							<Button
								onClick={() => handleOpenChange(false)}
								variant="outline"
							>
								Cancel
							</Button>
							<Button
								disabled={!isPhoneValid || isPending}
								onClick={handleContinue}
							>
								{isPending ? "Sending..." : "Continue"}
							</Button>
						</DialogFooter>
					</>
				)}

				{step === "enter-code" && (
					<>
						<DialogHeader>
							<DialogTitle>Enter Verification Code</DialogTitle>
							<DialogDescription>
								We sent a 6-digit code to {phone}
							</DialogDescription>
						</DialogHeader>
						<div className="space-y-4 py-4">
							<div className="space-y-2">
								<Label htmlFor="code">Verification Code</Label>
								<Input
									id="code"
									maxLength={6}
									onChange={(e) => {
										// Only allow digits
										const value = e.target.value.replace(
											/\D/g,
											"",
										);
										setCode(value);
									}}
									placeholder="123456"
									type="text"
									value={code}
								/>
							</div>
						</div>
						<DialogFooter className="flex-col gap-2 sm:flex-row">
							<Button
								className="sm:mr-auto"
								disabled={isPending}
								onClick={() => setStep("enter-phone")}
								variant="ghost"
							>
								Back
							</Button>
							<Button
								disabled={isPending}
								onClick={handleResendCode}
								variant="outline"
							>
								{sendCode.isPending
									? "Sending..."
									: "Resend Code"}
							</Button>
							<Button
								disabled={!isCodeValid || isPending}
								onClick={handleVerify}
							>
								{verifyCode.isPending
									? "Verifying..."
									: "Verify"}
							</Button>
						</DialogFooter>
					</>
				)}

				{step === "success" && (
					<>
						<DialogHeader>
							<DialogTitle>WhatsApp Verified</DialogTitle>
						</DialogHeader>
						<div className="flex flex-col items-center gap-4 py-8">
							<CheckCircle2 className="size-16 text-green-500" />
							<p className="text-center text-muted-foreground">
								Your WhatsApp number has been verified
								successfully. You can now receive notifications
								via WhatsApp.
							</p>
						</div>
						<DialogFooter>
							<Button onClick={handleDone}>Done</Button>
						</DialogFooter>
					</>
				)}
			</DialogContent>
		</Dialog>
	);
}
