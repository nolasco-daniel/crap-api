class GreetController {
    async greet(req, res) {
        return res.json({
            success: true,
            message: "Hello from Living Sprite team! 🎉🫶✨✨"
        })
    }
}

const greetController = new GreetController();
export const greetAdmin = greetController.greet.bind(greetController);