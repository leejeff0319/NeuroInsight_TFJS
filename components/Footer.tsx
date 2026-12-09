const Footer = () => {
    return (
        <footer className="border-t">
            <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:justify-between sm:px-6">
                <span className="font-medium text-foreground">NeuroQ</span>
                <span>This model is only for reference, and should NOT be used for diagnosis.</span>
            </div>
        </footer>
    );
};

export default Footer;
